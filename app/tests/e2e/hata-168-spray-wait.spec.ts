import { expect, test, type Page } from '@playwright/test';
import { openHistory, setup, spray } from './helpers/farm';
import { iphone } from './helpers/iphone';

// hata-168 (1, 2; what is left of hata-167): (1) reads slower than the 1.5 s of dataSettled() still drew the sprayed planting as «free»; (2) Back during the wait showed the old Σήμερα.
// Slow index reads stand for a slow phone. Parts (3) and (4) of the item are hata-168b.

/** Index reads of these tables answer `ms` late (the save's own writes are not touched). */
async function slow(page: Page, tables: string[], ms: number): Promise<void> {
  await page.evaluate(({ tables, ms }) => {
    const w = window as unknown as { __late: number }; w.__late = 0;
    const own = Object.getOwnPropertyDescriptor(IDBRequest.prototype, 'onsuccess')!;
    Object.defineProperty(IDBRequest.prototype, 'onsuccess', { configurable: true, get() { return own.get!.call(this); }, set(h: ((this: IDBRequest, ev: Event) => unknown) | null) {
      const src = this.source as unknown; const store = src instanceof IDBIndex ? src.objectStore.name : '';
      own.set!.call(this, typeof h === 'function' && tables.includes(store) ? function (this: IDBRequest, ev: Event) { w.__late++; setTimeout(() => { h.call(this, ev); }, ms); } : h);
    } });
  }, { tables, ms });
}
/** The save has written its record and the screen is re-reading it (the save is still waiting). */
const reading = (page: Page) => page.waitForFunction(() => (window as unknown as { __late: number }).__late > 0);
/** Every commit of Σήμερα (not the form) that offers the sprayed planting as free is recorded. */
async function watchFree(page: Page): Promise<void> {
  await page.evaluate(() => {
    const w = window as unknown as { __free: string[] }; w.__free = [];
    new MutationObserver(() => {
      if (document.querySelector('[data-testid="spray-save"]') || !document.querySelector('[data-testid="spray-open"]')) return;
      const n = document.querySelector('[data-testid="num-cut"] strong')?.textContent ?? '';
      if ((n !== '' && (n !== '0' || !document.querySelector('[data-testid="today-held"]'))) || /ελεύθερη/i.test(document.querySelector('main')?.textContent ?? '')) w.__free.push(n);
    }).observe(document, { subtree: true, childList: true, characterData: true, attributes: true });
  });
}
const free = (page: Page) => page.evaluate(() => (window as unknown as { __free: string[] }).__free);

async function filled(page: Page): Promise<void> {
  await iphone(page);
  await setup(page, true);
  await expect(page.getByTestId('num-cut').locator('strong')).toHaveText('1');
  await spray(page);
}

test('(1) reads slower than the save waits: Σήμερα says it is loading, never «free»', async ({ page }) => {
  await filled(page);
  await watchFree(page);
  await slow(page, ['job_spray', 'job_plantings'], 3000);
  await page.getByTestId('spray-save').click();
  await expect(page.getByTestId('today-loading')).toBeVisible();
  await expect(page.getByTestId('cut-today')).toHaveCount(0);
  await expect(page.getByTestId('spray-open'), 'recording is still possible').toBeVisible();
  await expect(page.getByTestId('today-held')).toBeVisible();
  await expect(page.getByTestId('today-loading')).toHaveCount(0);
  expect(await free(page)).toEqual([]);
});

test('(2) escape try: Back while the save waits never shows the old Σήμερα, and the save is still confirmed', async ({ page }) => {
  await filled(page);
  await watchFree(page);
  await slow(page, ['job_spray', 'job_plantings'], 1000);
  await page.getByTestId('spray-save').click();
  await expect(page.getByTestId('spray-save')).toBeDisabled();
  await reading(page);
  await page.getByTestId('spray-back').click();
  await expect(page.getByTestId('today-held')).toBeVisible();
  await expect(page.getByTestId('spray-saved')).toBeVisible();
  expect(await free(page)).toEqual([]);
});
