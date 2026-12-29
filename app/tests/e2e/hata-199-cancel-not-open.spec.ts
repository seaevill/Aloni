import { expect, test, type Page } from '@playwright/test';
import { iphone } from './helpers/iphone';
import { openCustomers } from './helpers/tabs';
import { setup } from './helpers/farm';
import { rowsOf } from './helpers/refuse-write';

// hata-199: the cancel question stays open while the order changes under it (a sync round re-reads the list). `cancelCustomerOrder` refuses a row that is no longer `open`,
// and the screen then said «cancelled» although nothing was written. Test side only: the stored row is changed directly, and the next save on the page re-reads the list.
test.use({ viewport: { width: 375, height: 812 }, serviceWorkers: 'block' });

// `__noList`: every read of the order list is refused.
const NO_LIST = `(() => {
  for (const [proto, m] of [[IDBObjectStore.prototype, 'getAll'], [IDBObjectStore.prototype, 'openCursor'], [IDBIndex.prototype, 'getAll'], [IDBIndex.prototype, 'openCursor']]) {
    const orig = proto[m]; proto[m] = function () { if ((this.objectStore ?? this).name === 'customer_orders' && sessionStorage.getItem('__noList')) throw new DOMException('read refused by the test', 'UnknownError'); return orig.apply(this, arguments); };
  }
})();`;

type Order = Record<string, unknown> & { id: string; crates_str: string; status: string; updated_at: string };
const orders = (page: Page): Promise<Order[]> => rowsOf<Order>(page, 'customer_orders');
const stored = async (page: Page): Promise<string[]> => (await orders(page)).map((r) => `${r.crates_str} ${r.status}`).sort();

async function type(page: Page, crates: string): Promise<void> {
  await page.getByTestId('order-crop-spinach').click();
  await page.getByTestId('order-crates').fill(crates);
}

/** A REAL farm with server orders, one customer, his page open with one spinach order of 12. */
async function open(page: Page): Promise<string[]> {
  await page.addInitScript(NO_LIST);
  await page.clock.setFixedTime(new Date('2026-11-16T10:00:00Z'));
  const errors = await iphone(page);
  await setup(page, false);
  await page.evaluate(() => new Promise<void>((ok) => { const r = indexedDB.open('aloni'); r.onsuccess = () => { const tx = r.result.transaction('settings', 'readwrite'); tx.objectStore('settings').put({ key: 'readiness', value: { migration: '0037' } }); tx.oncomplete = () => { r.result.close(); ok(); }; }; }));
  await page.reload();
  await page.locator('nav.tabs [data-tab="more"]').click();
  await openCustomers(page);
  await page.getByTestId('customer-add').click();
  await page.getByTestId('customer-name').fill('Μαρία Παπά');
  await page.getByTestId('customer-save').click();
  await page.getByTestId('customer').filter({ hasText: 'Μαρία Παπά' }).click();
  await type(page, '12');
  await page.getByTestId('order-save').click();
  await expect(page.getByTestId('order-saved')).toBeVisible();
  await page.clock.setFixedTime(new Date('2026-11-16T11:00:00Z'));
  return errors;
}

/** The cancel question is open; the stored order then gets `status` (as a pull would write it) and the list is read again (a second order saved on the same page). */
async function changedUnderTheQuestion(page: Page, status: 'sent' | 'cancelled'): Promise<Order> {
  await page.getByTestId('order-cancel').click();
  const [row] = await orders(page);
  const next = { ...row!, status };
  await page.evaluate((r) => new Promise<void>((ok) => { const q = indexedDB.open('aloni'); q.onsuccess = () => { const tx = q.result.transaction('customer_orders', 'readwrite'); tx.objectStore('customer_orders').put(r); tx.oncomplete = () => { q.result.close(); ok(); }; }; }), next);
  await type(page, '3');
  await page.getByTestId('order-save').click();
  await expect(page.getByTestId(status === 'sent' ? 'customer-order' : 'customer-order-cancelled').filter({ hasText: '12 κλούβες' })).toContainText(status === 'sent' ? 'στάλθηκε' : 'ακυρώθηκε');
  await expect(page.getByTestId('order-cancel-yes')).toBeVisible();
  return next;
}
const twelve = async (page: Page): Promise<Order> => (await orders(page)).find((r) => r.crates_str === '12')!;

test('the order was sent while the question was open -> not said «cancelled», nothing written, the line shows «sent»', async ({ page }) => {
  const errors = await open(page);
  const before = await changedUnderTheQuestion(page, 'sent');
  await page.getByTestId('order-cancel-yes').click();
  await expect(page.getByTestId('save-failed').or(page.getByTestId('order-change-done'))).toBeVisible();
  await expect(page.getByTestId('save-failed')).toBeVisible();
  await expect(page.getByTestId('order-change-done')).toHaveCount(0);
  expect(await twelve(page)).toEqual(before);
  expect(await stored(page)).toEqual(['12 sent', '3 open']);
  await page.getByTestId('order-cancel-no').click();
  await expect(page.getByTestId('order-change-done')).toHaveCount(0);
  await expect(page.getByTestId('customer-order').filter({ hasText: '12 κλούβες' })).toContainText('στάλθηκε');
  expect(errors).toEqual([]);
});

test('the order was cancelled elsewhere while the question was open -> said «cancelled» (it is), the row is not rewritten', async ({ page }) => {
  const errors = await open(page);
  const before = await changedUnderTheQuestion(page, 'cancelled');
  await page.getByTestId('order-cancel-yes').click();
  await expect(page.getByTestId('order-change-done')).toBeVisible();
  await expect(page.getByTestId('save-failed')).toHaveCount(0);
  expect(await twelve(page)).toEqual(before);
  expect(await stored(page)).toEqual(['12 cancelled', '3 open']);
  expect(errors).toEqual([]);
});

// bekçi note 2 on PR 1534: the «orders unread -> write nothing» gate opens again once the read works, without leaving the page
test('order list unreadable: refused tap after tap; readable again -> the next tap reads and shows the list, the one after writes', async ({ page }) => {
  await open(page);
  const tap = async (): Promise<void> => { const b = page.getByTestId('order-save'); await b.click(); await expect(b).toBeEnabled(); };
  await page.evaluate(() => sessionStorage.setItem('__noList', '1'));
  await page.getByTestId('customer-back').click();
  await page.getByTestId('customer').filter({ hasText: 'Μαρία Παπά' }).click();
  await expect(page.getByTestId('orders-list-failed')).toBeVisible();
  await type(page, '5'); await tap(); await tap();
  await expect(page.getByTestId('save-failed')).toBeVisible();
  await expect(page.getByTestId('order-saved')).toHaveCount(0);
  await page.evaluate(() => sessionStorage.removeItem('__noList'));   // the rows are read by the test only now: the same switch refuses its read
  expect(await stored(page)).toEqual(['12 open']);
  await tap();
  await expect(page.getByTestId('customer-order')).toHaveCount(1);
  await expect(page.getByTestId('orders-list-failed')).toHaveCount(0);
  expect(await stored(page)).toEqual(['12 open']);
  await tap();
  await expect(page.getByTestId('order-saved')).toBeVisible();
  await expect(page.getByTestId('save-failed')).toHaveCount(0);
  await expect(page.getByTestId('customer-order')).toHaveCount(2);
  expect(await stored(page)).toEqual(['12 open', '5 open']);
});
