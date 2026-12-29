import { expect, test, type Page } from '@playwright/test';
import { iphone } from './helpers/iphone';
import { openCustomers } from './helpers/tabs';
import { setup } from './helpers/farm';
import { REFUSE_WRITE, refuseWrite, rowsOf } from './helpers/refuse-write';
import { REFUSE_READ, isInjectedRefusal, refuseRead } from './helpers/refuse-read';

// hata-197: a customer's order on the server path. `put` can reject AFTER the row landed (the sync counters are read next): the screen said «not saved» and could say «no orders», and typing the order
// again after leaving the page wrote a second row. The refusal comes from the test side only (no app hook). A resilience test is never retried.
test.describe.configure({ retries: 0 });
test.use({ viewport: { width: 375, height: 812 }, serviceWorkers: 'block' });

// refusals next to REFUSE_READ (which holds one store at a time): `__noRow` = the look-up of ONE stored order, `__noList` = every read of the orders
const REFUSE_ORDERS = `(() => { for (const [proto, m, flag] of [[IDBObjectStore.prototype, 'get', '__noRow'], [IDBObjectStore.prototype, 'getAll', '__noList'], [IDBObjectStore.prototype, 'openCursor', '__noList'], [IDBIndex.prototype, 'getAll', '__noList'], [IDBIndex.prototype, 'openCursor', '__noList']]) {
  const orig = proto[m]; proto[m] = function () { const s = this.objectStore ?? this; if (s.name === 'customer_orders' && sessionStorage.getItem(flag)) throw new DOMException('read refused by the test', 'UnknownError'); return orig.apply(this, arguments); };
} })();`;
const flag = (page: Page, name: string, on: boolean): Promise<void> => page.evaluate(([n, v]) => (v ? sessionStorage.setItem(n as string, '1') : sessionStorage.removeItem(n as string)), [name, on] as const);

/** A REAL farm whose owner confirmed 0037 (orders are SERVER rows), one customer, his page open with a spinach order of 12 typed in. */
async function open(page: Page): Promise<string[]> {
  await page.addInitScript(REFUSE_READ); await page.addInitScript(REFUSE_WRITE); await page.addInitScript(REFUSE_ORDERS);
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
  await openPage(page);
  await type(page);
  return errors;
}
const openPage = (page: Page): Promise<void> => page.getByTestId('customer').filter({ hasText: 'Μαρία Παπά' }).click();
async function type(page: Page): Promise<void> { await page.getByTestId('order-crop-spinach').click(); await page.getByTestId('order-crates').fill('12'); }
async function tap(page: Page): Promise<void> { const b = page.getByTestId('order-save'); await expect(b).toBeEnabled(); await b.click(); await expect(b).toBeEnabled(); }
type Order = Record<string, unknown> & { id: string; crates_str: string };
const orders = (page: Page): Promise<Order[]> => rowsOf<Order>(page, 'customer_orders');
/** Rows stored and lines on the page, together. */
const seen = async (page: Page): Promise<{ rows: string[]; lines: number }> => ({ rows: (await orders(page)).map((r) => r.crates_str), lines: await page.getByTestId('customer-order').count() });
/** The order is written, but neither the counters nor the row can be read: nothing can tell, so the form says «not saved». */
async function writtenButNotSaid(page: Page): Promise<void> {
  await refuseRead(page, { store: 'outbox', afterWrite: true });
  await flag(page, '__noRow', true);
  await tap(page);
  await expect(page.getByTestId('save-failed')).toBeVisible();
}
const lift = async (page: Page): Promise<void> => { await refuseRead(page, undefined); await flag(page, '__noRow', false); await flag(page, '__noList', false); };
async function leave(page: Page, errors: string[]): Promise<void> { await page.goto('about:blank'); expect(errors.filter((e) => !isInjectedRefusal(e))).toEqual([]); }

test('the write lands and the read inside it is refused -> saved, one row, shown, the form is empty', async ({ page }) => {
  const errors = await open(page);
  await refuseRead(page, { store: 'outbox', afterWrite: true });
  await tap(page);
  await expect(page.getByTestId('order-saved')).toBeVisible();
  await expect(page.getByTestId('save-failed')).toHaveCount(0);
  await expect(page.getByTestId('order-crates')).toHaveValue('');
  await expect(page.getByTestId('customer-order')).toContainText('12 κλούβες');
  await refuseRead(page, undefined);
  await tap(page);   // nothing typed, nothing to add
  expect(await seen(page)).toEqual({ rows: ['12'], lines: 1 });
  await type(page); await tap(page);   // control: the NEXT order is a second row
  await expect(page.getByTestId('customer-order')).toHaveCount(2);
  expect((await orders(page)).length).toBe(2);
  await leave(page, errors);
});

test('written but not readable back -> «not saved», the page SHOWS the order, after leave and re-enter too; no «no orders»', async ({ page }) => {
  const errors = await open(page);
  await writtenButNotSaid(page);
  await expect(page.getByTestId('customer-order')).toContainText('12 κλούβες');
  await expect(page.getByTestId('customer-orders-none')).toHaveCount(0);
  await lift(page);
  await page.getByTestId('customer-back').click();
  await openPage(page);
  await expect(page.getByTestId('customer-order')).toContainText('12 κλούβες');
  expect(await seen(page)).toEqual({ rows: ['12'], lines: 1 });
  await leave(page, errors);
});

test('written and the whole order list unreadable -> no «no orders» claim; leaving and re-entering reads it again', async ({ page }) => {
  const errors = await open(page);
  await flag(page, '__noList', true);
  await writtenButNotSaid(page);
  await expect(page.getByTestId('orders-list-failed')).toBeVisible();
  await expect(page.getByTestId('customer-orders-none')).toHaveCount(0);
  await page.getByTestId('customer-back').click();
  await openPage(page);
  await expect(page.getByTestId('orders-list-failed')).toBeVisible();
  await expect(page.getByTestId('customer-orders-none')).toHaveCount(0);
  await lift(page);
  await page.getByTestId('customer-back').click();
  await openPage(page);
  await expect(page.getByTestId('customer-order')).toContainText('12 κλούβες');
  await expect(page.getByTestId('orders-list-failed')).toHaveCount(0);
  expect(await seen(page)).toEqual({ rows: ['12'], lines: 1 });
  await leave(page, errors);
});

test('the same form tapped again after «not saved» -> the stored row is recognised: saved, still one row', async ({ page }) => {
  const errors = await open(page);
  await writtenButNotSaid(page);
  await lift(page);
  await tap(page);
  await expect(page.getByTestId('order-saved')).toBeVisible();
  await expect(page.getByTestId('save-failed')).toHaveCount(0);
  expect(await seen(page)).toEqual({ rows: ['12'], lines: 1 });
  await leave(page, errors);
});

test('the write itself is refused -> «not saved», no row, the form keeps the crates; the next tap writes one row', async ({ page }) => {
  const errors = await open(page);
  await refuseWrite(page, { store: 'customer_orders' });
  await tap(page);
  await expect(page.getByTestId('save-failed')).toBeVisible();
  await expect(page.getByTestId('order-saved')).toHaveCount(0);
  await expect(page.getByTestId('order-crates')).toHaveValue('12');
  await expect(page.getByTestId('customer-orders-none')).toBeVisible();
  expect(await orders(page)).toEqual([]);
  await refuseWrite(page, undefined);
  await tap(page);
  await expect(page.getByTestId('order-saved')).toBeVisible();
  expect(await seen(page)).toEqual({ rows: ['12'], lines: 1 });
  await leave(page, errors);
});

// one test per compared field: a stored row under this form's id that differs in ONE of them is not «saved»
for (const [field, other] of [['customer_id', 'other'], ['crop_id', 'other'], ['crates_str', '7'], ['for_day', '2026-11-30'], ['status', 'cancelled'], ['deleted_at', '2026-11-16T10:00:00.000Z']] as const) {
  test(`a stored order that differs in ${field} is not taken for this one`, async ({ page }) => {
    const errors = await open(page);
    await writtenButNotSaid(page);
    await lift(page);
    await page.evaluate(([f, v]) => new Promise<void>((ok) => { const r = indexedDB.open('aloni'); r.onsuccess = () => { const s = r.result.transaction('customer_orders', 'readwrite'); const q = s.objectStore('customer_orders').getAll(); q.onsuccess = () => { s.objectStore('customer_orders').put({ ...q.result[0], [f as string]: v }); }; s.oncomplete = () => { r.result.close(); ok(); }; }; }), [field, other] as const);
    await tap(page);
    await expect(page.getByTestId('save-failed')).toBeVisible();
    await expect(page.getByTestId('order-saved')).toHaveCount(0);
    await expect(page.getByTestId('order-crates')).toHaveValue('12');
    expect((await orders(page)).length).toBe(1);
    await leave(page, errors);
  });
}
