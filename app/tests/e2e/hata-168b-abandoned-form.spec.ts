import { expect, test, type Page } from '@playwright/test';
import { setup, spray } from './helpers/farm';
import { iphone } from './helpers/iphone';

// hata-168b (3): Back while a save waits, then the same form opened again: the OLD save's late «done» closed the NEW form, and what was typed in it was lost.
// Slow index reads stand for a slow phone (as in hata-168-spray-wait.spec.ts).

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
/** The save has written its record and is waiting for the screen to re-read it. */
const reading = (page: Page) => page.waitForFunction(() => (window as unknown as { __late: number }).__late > 0);
/** The phone's Back on a form with something typed asks first. */
const phoneBack = async (page: Page) => { await page.goBack(); await page.getByRole('button', { name: 'Φεύγω' }).click(); };
/** A save waits at most 1.5 s (dataSettled), so 2.5 s on the page's clock later the old one has ended. Nothing on screen says it: the point is that nothing happens. */
const oldSaveEnds = async (page: Page) => page.waitForFunction((t) => performance.now() - t > 2500, await page.evaluate(() => performance.now()));

test('(3) escape try: the spraying left by Back never closes the next spraying form', async ({ page }) => {
  await iphone(page);
  await setup(page, true);
  await spray(page);
  await slow(page, ['job_spray', 'job_plantings'], 1000);
  await page.getByTestId('spray-save').click();
  await reading(page);
  await page.getByTestId('spray-back').click();
  await page.getByTestId('spray-open').click();
  const typed = page.getByTestId('spray-start');
  await typed.fill('2026-01-05T07:30');
  await oldSaveEnds(page);
  await expect(typed).toHaveValue('2026-01-05T07:30');
  await phoneBack(page);                                 // the old save is still confirmed on Σήμερα
  await expect(page.getByTestId('spray-saved')).toBeVisible();
});

test('(3) escape try: the harvest left by Back never closes the next harvest form, and it is still confirmed', async ({ page }) => {
  await iphone(page);
  await setup(page, true);
  const fill = async () => {
    await page.getByTestId('harvest-open').click();
    await page.getByTestId('harvest-chip').first().click();
    await page.getByTestId('harvest-crates').fill('3');
  };
  await fill();
  await page.getByTestId('harvest-cutby-option').first().click();
  await slow(page, ['job_harvest'], 1000);
  await page.getByTestId('harvest-save').click();
  await reading(page);
  await page.getByTestId('appbar-back').click();
  await fill();
  await oldSaveEnds(page);
  await expect(page.getByTestId('harvest-crates')).toHaveValue('3');
  await phoneBack(page);
  await expect(page.getByTestId('harvest-saved')).toBeVisible();
});
