import { expect, test, type Page } from '@playwright/test';
import { setup, spray } from './helpers/farm';
import { iphone } from './helpers/iphone';

// hata-168d: a save is still waiting, Back, the same form opened again and closed with its own Back/«Ακύρωση»: the late «saved» line of the FIRST record was removed (the record is there, the owner could enter it twice).
// The rule: a form's saved line is cleared when that form is OPENED; closing a form without saving never touches it (so an older line cannot pass for the cancelled form's).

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
/** A save waits at most 1.5 s (dataSettled), so 2.5 s on the page's clock later the old one has ended. Nothing on the open form says it. */
const oldSaveEnds = async (page: Page) => page.waitForFunction((t) => performance.now() - t > 2500, await page.evaluate(() => performance.now()));

async function fillHarvest(page: Page): Promise<void> {
  await page.getByTestId('harvest-chip').first().click();
  await page.getByTestId('harvest-crates').fill('3');
  await page.getByTestId('harvest-cutby-option').first().click();
}

test('the late «saved» of a spraying stays when the reopened form is closed by its Back', async ({ page }) => {
  await iphone(page);
  await setup(page, true);
  await spray(page);
  await slow(page, ['job_spray', 'job_plantings'], 1000);
  await page.getByTestId('spray-save').click();
  await reading(page);
  await page.getByTestId('spray-back').click();
  await page.getByTestId('spray-open').click();
  await oldSaveEnds(page);
  await page.getByTestId('spray-back').click();
  await expect(page.getByTestId('spray-saved')).toBeVisible();
});

test('the late «saved» of a harvest stays when the reopened form is cancelled', async ({ page }) => {
  await iphone(page);
  await setup(page, true);
  await page.getByTestId('harvest-open').click();
  await fillHarvest(page);
  await slow(page, ['job_harvest'], 1000);
  await page.getByTestId('harvest-save').click();
  await reading(page);
  await page.getByTestId('appbar-back').click();
  await page.getByTestId('harvest-open').click();
  await oldSaveEnds(page);
  await page.getByTestId('harvest-cancel').click();
  await expect(page.getByTestId('harvest-saved')).toBeVisible();
});

test('escape try: an older spraying line never passes for a cancelled or left new form, by any way of opening it', async ({ page }) => {
  await iphone(page);
  await setup(page, true);
  const save = async () => {
    await spray(page);
    await page.getByTestId('spray-save').click();
    await expect(page.getByTestId('spray-saved')).toBeVisible();
  };
  const gone = async () => {
    await expect(page.getByTestId('spray-open')).toBeVisible();
    await expect(page.getByTestId('spray-saved')).toHaveCount(0);
  };
  await save();
  await page.getByTestId('spray-open').click();
  await page.getByTestId('spray-back').click();
  await gone();
  await save();
  await page.getByTestId('quick-open').click();
  await page.getByTestId('quick-spray').click();
  await page.getByTestId('spray-back').click();
  await gone();
  await save();
  await page.getByTestId('spray-open').click();
  await expect(page.getByTestId('spray-back')).toBeVisible();
  await page.goBack();                                   // the phone's Back closes the form the same way
  await gone();
});

test('escape try: an older harvest line never passes for a cancelled new form, by any way of opening it', async ({ page }) => {
  await iphone(page);
  await setup(page, true);
  const save = async () => {
    await page.getByTestId('harvest-open').click();
    await fillHarvest(page);
    await page.getByTestId('harvest-save').click();
    await expect(page.getByTestId('harvest-saved')).toBeVisible();
  };
  const cancelled = async () => {
    await page.getByTestId('harvest-cancel').click();
    await expect(page.getByTestId('harvest-open')).toBeVisible();
    await expect(page.getByTestId('harvest-saved')).toHaveCount(0);
  };
  await save();
  await page.getByTestId('harvest-open').click();
  await cancelled();
  await save();
  await page.getByTestId('quick-open').click();
  await page.getByTestId('quick-harvest').click();
  await cancelled();
  await save();
  await page.getByTestId('num-cut').click();             // the «Κοπή» button of a row in the cut list
  await page.getByTestId('sheet-cut-harvest').first().click();
  await cancelled();
});
