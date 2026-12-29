import { expect, test, type Page } from '@playwright/test';
import { iphone } from './helpers/iphone';
import { openCustomers } from './helpers/tabs';
import { setup } from './helpers/farm';
import { rowsOf } from './helpers/refuse-write';
import { REFUSE_READ, isInjectedRefusal, refuseRead } from './helpers/refuse-read';

// hata-194: the customer row is written, but neither the sync counters nor the row can be read, so the form says «not saved». Leaving the form must read the list again:
// a stale list said «no customers», and adding the same person again wrote a second row. A resilience test is never retried.
test.describe.configure({ retries: 0 });
test.use({ viewport: { width: 375, height: 812 }, serviceWorkers: 'block' });

// a second read refusal next to REFUSE_READ (which holds one store at a time): the look-up of one stored customer
const REFUSE_ROW_GET = `(() => { const get = IDBObjectStore.prototype.get; IDBObjectStore.prototype.get = function (key) { if (this.name === 'customers' && sessionStorage.getItem('__refuseRowGet')) throw new DOMException('read refused by the test', 'UnknownError'); return get.apply(this, arguments); }; })();`;

/** A REAL farm whose owner confirmed 0037 (customers are SERVER rows), one typed customer, written but answered «not saved». Both refusals are lifted before it returns. */
async function writtenButNotSaid(page: Page): Promise<string[]> {
  await page.addInitScript(REFUSE_READ); await page.addInitScript(REFUSE_ROW_GET);
  await page.clock.setFixedTime(new Date('2026-11-16T10:00:00Z'));
  const errors = await iphone(page);
  await setup(page, false);
  await page.evaluate(() => new Promise<void>((ok) => { const r = indexedDB.open('aloni'); r.onsuccess = () => { const tx = r.result.transaction('settings', 'readwrite'); tx.objectStore('settings').put({ key: 'readiness', value: { migration: '0037' } }); tx.oncomplete = () => ok(); }; }));
  await page.reload();
  await page.locator('nav.tabs [data-tab="more"]').click();
  await openCustomers(page);
  await page.getByTestId('customer-add').click();
  await page.getByTestId('customer-name').fill('Μαρία Παπά');
  await page.getByTestId('customer-phone').fill('6900000000');
  await page.getByTestId('customer-note').fill('πρωί');
  await refuseRead(page, { store: 'outbox', afterWrite: true });
  await page.evaluate(() => sessionStorage.setItem('__refuseRowGet', '1'));
  await page.getByTestId('customer-save').click();
  await expect(page.getByTestId('save-failed')).toBeVisible();
  await refuseRead(page, undefined);
  await page.evaluate(() => sessionStorage.removeItem('__refuseRowGet'));
  return errors;
}
const stored = async (page: Page): Promise<string[]> => (await rowsOf<{ name: string; phone: string; note: string }>(page, 'customers')).map((r) => `${r.name}|${r.phone}|${r.note}`);
const ROW = 'Μαρία Παπά|6900000000|πρωί';
async function leave(page: Page, errors: string[]): Promise<void> { await page.goto('about:blank'); expect(errors.filter((e) => !isInjectedRefusal(e))).toEqual([]); }

test('leaving the form reads the list again: the written customer is there, not «no customers»', async ({ page }) => {
  const errors = await writtenButNotSaid(page);
  await page.getByTestId('customer-new-back').click();
  await expect(page.getByTestId('customer')).toHaveText(/Μαρία Παπά/);
  await expect(page.getByTestId('customers-none')).toHaveCount(0);
  expect(await stored(page)).toEqual([ROW]);
  await leave(page, errors);
});

test('leaving the form while the list cannot be read: the existing error, no «no customers», no add; the retry shows the row', async ({ page }) => {
  const errors = await writtenButNotSaid(page);
  await refuseRead(page, { store: 'customers' });
  await page.getByTestId('customer-new-back').click();
  await expect(page.getByTestId('customers-unread')).toBeVisible();
  await expect(page.getByTestId('customers-none')).toHaveCount(0);
  await expect(page.getByTestId('customer-add')).toHaveCount(0);
  await refuseRead(page, undefined);
  await page.getByTestId('customers-unread').getByRole('button').click();
  await expect(page.getByTestId('customer')).toHaveText(/Μαρία Παπά/);
  expect(await stored(page)).toEqual([ROW]);
  await leave(page, errors);
});

// hata-193's «written only if the stored row says what was typed», field by field (its test covers only the name)
for (const [field, other, typed] of [['phone', '6911111111', '6900000000'], ['note', 'απόγευμα', 'πρωί']] as const) {
  test(`a changed ${field} is not taken for written; the typed one is, once`, async ({ page }) => {
    const errors = await writtenButNotSaid(page);
    const save = page.getByTestId('customer-save');
    await page.getByTestId(`customer-${field}`).fill(other);
    await save.click();
    await expect(save.or(page.getByTestId('customers'))).toBeVisible();
    await expect(page.getByTestId('save-failed')).toBeVisible();
    await page.getByTestId(`customer-${field}`).fill(typed);
    await save.click();
    await expect(page.getByTestId('customer')).toHaveCount(1);
    expect(await stored(page)).toEqual([ROW]);
    await leave(page, errors);
  });
}
