import { expect, test, type Page } from '@playwright/test';
import { setup, spray } from './helpers/farm';
import { iphone } from './helpers/iphone';

// hata-171: «save and add another product» (tank mix) writes a record but told «Σήμερα» nothing: leaving the form afterwards showed no «saved» line, so the owner could enter the same spraying twice.

async function ready(page: Page): Promise<void> {
  await iphone(page);
  await setup(page, true);
  await spray(page);
}
/** The first product of the mix is on file and the form waits for the next one. */
async function mixSaved(page: Page): Promise<void> {
  await page.getByTestId('spray-save-mix').click();
  await expect(page.getByTestId('spray-mix-note')).toBeVisible();
}

for (const [name, leave] of [
  ['its Back', (page: Page) => page.getByTestId('spray-back').click()],
  ['«Ακύρωση»', (page: Page) => page.getByRole('button', { name: 'Ακύρωση', exact: true }).click()],
  ['the phone\'s Back', (page: Page) => page.goBack()],
] as const) {
  test(`«saved» shows on Today when the form is left by ${name} after a tank-mix save`, async ({ page }) => {
    await ready(page);
    await mixSaved(page);
    await leave(page);
    await expect(page.getByTestId('spray-saved')).toBeVisible();
  });
}

test('escape try: a refused tank-mix save writes nothing and shows no «saved» line', async ({ page }) => {
  await iphone(page);
  await setup(page, true);
  await page.getByTestId('spray-open').click();
  await page.getByTestId('spray-save-mix').click();
  await expect(page.getByTestId('spray-error')).toBeVisible();
  await page.getByTestId('spray-back').click();
  await expect(page.getByTestId('spray-open')).toBeVisible();
  await expect(page.getByTestId('spray-saved')).toHaveCount(0);
});

test('escape try: a tank-mix «saved» line never passes for the next form, left unsaved', async ({ page }) => {
  await ready(page);
  await mixSaved(page);
  await page.getByTestId('spray-back').click();
  await page.getByTestId('spray-open').click();
  await page.getByTestId('spray-back').click();
  await expect(page.getByTestId('spray-open')).toBeVisible();
  await expect(page.getByTestId('spray-saved')).toHaveCount(0);
});

test('«saved» still arrives when the form is left while the tank-mix save is waiting', async ({ page }) => {
  await ready(page);
  await page.evaluate(() => {   // the re-read after the save is slow: Back comes first
    const own = Object.getOwnPropertyDescriptor(IDBRequest.prototype, 'onsuccess')!;
    const w = window as unknown as { __late: number }; w.__late = 0;
    Object.defineProperty(IDBRequest.prototype, 'onsuccess', { configurable: true, get() { return own.get!.call(this); }, set(h: ((this: IDBRequest, ev: Event) => unknown) | null) {
      const src = this.source as unknown; const store = src instanceof IDBIndex ? src.objectStore.name : '';
      own.set!.call(this, typeof h === 'function' && (store === 'job_spray' || store === 'job_plantings') ? function (this: IDBRequest, ev: Event) { w.__late++; setTimeout(() => { h.call(this, ev); }, 1000); } : h);
    } });
  });
  await page.getByTestId('spray-save-mix').click();
  await page.waitForFunction(() => (window as unknown as { __late: number }).__late > 0);
  await page.getByTestId('spray-back').click();
  await expect(page.getByTestId('spray-saved')).toBeVisible();
});
