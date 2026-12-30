import { expect, test, type Page } from '@playwright/test';
import { iphone } from './helpers/iphone';
import { openCustomers } from './helpers/tabs';
import { setup } from './helpers/farm';
import { REFUSE_WRITE, refuseWrite, rowsOf } from './helpers/refuse-write';

// hata-201: (1) server orders: a correction or a cancel wrote the row of the SCREEN's list. An order changed in storage since that read (a pull of this phone) was written back whole, as it was on screen.
// (2) phone-only orders: after a refusal for a line that is gone, the question stayed pending and opened by itself on a later line with the same key. Test side only: the stored data is changed directly, the list is NOT re-read.
test.use({ viewport: { width: 375, height: 812 }, serviceWorkers: 'block' });

type Order = Record<string, unknown> & { id: string; crates_str: string; status: string };
type File = { days: Record<string, unknown> };

/** A REAL farm, one customer, his page open with one spinach order of 12. `server`: the owner confirmed 0037, so orders are SERVER rows. */
async function open(page: Page, server: boolean): Promise<string[]> {
  await page.clock.setFixedTime(new Date('2026-11-16T10:00:00Z'));
  const errors = await iphone(page);
  await setup(page, false);
  if (server) {
    await page.evaluate(() => new Promise<void>((ok) => { const r = indexedDB.open('aloni'); r.onsuccess = () => { const tx = r.result.transaction('settings', 'readwrite'); tx.objectStore('settings').put({ key: 'readiness', value: { migration: '0037' } }); tx.oncomplete = () => { r.result.close(); ok(); }; }; }));
    await page.reload();
  }
  await page.locator('nav.tabs [data-tab="more"]').click();
  await openCustomers(page);
  await page.getByTestId('customer-add').click();
  await page.getByTestId('customer-name').fill('Μαρία Παπά');
  await page.getByTestId('customer-save').click();
  await page.getByTestId('customer').filter({ hasText: 'Μαρία Παπά' }).click();
  await order(page);
  await page.clock.setFixedTime(new Date('2026-11-16T11:00:00Z'));
  return errors;
}
async function order(page: Page): Promise<void> {
  await page.getByTestId('order-crop-spinach').click();
  await page.getByTestId('order-crates').fill('12');
  await page.getByTestId('order-save').click();
  await expect(page.getByTestId('order-saved')).toBeVisible();
}
const put = (page: Page, store: string, row: unknown): Promise<void> => page.evaluate(([s, r]) => new Promise<void>((ok) => { const q = indexedDB.open('aloni'); q.onsuccess = () => { const tx = q.result.transaction(s as string, 'readwrite'); tx.objectStore(s as string).put(r); tx.oncomplete = () => { q.result.close(); ok(); }; }; }), [store, row] as const);
const one = async (page: Page): Promise<Order> => (await rowsOf<Order>(page, 'customer_orders'))[0]!;
const queued = async (page: Page): Promise<number> => (await rowsOf<{ table: string }>(page, 'outbox')).filter((o) => o.table === 'customer_orders').length;

/** The question is open; the stored row then changes, and nothing re-reads the list. */
async function underTheQuestion(page: Page, kind: 'edit' | 'cancel', patch: Record<string, unknown>): Promise<Order> {
  await page.getByTestId(`order-${kind}`).click();
  if (kind === 'edit') await page.getByTestId('order-edit-crates').fill('7');
  const next = { ...(await one(page)), ...patch } as Order;
  await put(page, 'customer_orders', next);
  return next;
}
const confirm = async (page: Page, kind: 'edit' | 'cancel'): Promise<void> => {
  await page.getByTestId(kind === 'edit' ? 'order-edit-save' : 'order-cancel-yes').click();
  await expect(page.getByTestId('save-failed').or(page.getByTestId('order-change-done'))).toBeVisible();
};

for (const [kind, status, word] of [['edit', 'cancelled', 'ακυρώθηκε'], ['edit', 'sent', 'στάλθηκε'], ['cancel', 'sent', 'στάλθηκε']] as const) {
  test(`server ${kind}: the stored order is ${status}, the list not re-read -> the row stays as stored, «something went wrong», the line says so`, async ({ page }) => {
    const errors = await open(page, true);
    const before = await underTheQuestion(page, kind, { status });
    const ops = await queued(page);
    await confirm(page, kind);
    await expect(page.getByTestId('save-failed')).toBeVisible();
    await expect(page.getByTestId('order-change-done')).toHaveCount(0);
    await expect(page.getByTestId('order-edit-error')).toHaveCount(0);
    const line = page.getByTestId(status === 'sent' ? 'customer-order' : 'customer-order-cancelled');
    await expect(line).toContainText('12 κλούβες');
    await expect(line).toContainText(word);
    expect(await one(page)).toEqual(before);
    expect(await queued(page)).toBe(ops);
    expect(errors).toEqual([]);
  });
}

test('server edit refused while the list cannot be read -> the form and the typed number come back with the list', async ({ page }) => {
  await page.addInitScript(REFUSE_WRITE);
  await page.addInitScript(() => {
    for (const [proto, m] of [[IDBObjectStore.prototype, 'getAll'], [IDBObjectStore.prototype, 'openCursor'], [IDBIndex.prototype, 'getAll'], [IDBIndex.prototype, 'openCursor']] as const) {
      const orig = (proto as any)[m]; (proto as any)[m] = function (this: any, ...a: unknown[]) { if ((this.objectStore ?? this).name === 'customer_orders' && sessionStorage.getItem('__noList')) throw new DOMException('read refused by the test', 'UnknownError'); return orig.apply(this, a); };
    }
  });
  await open(page, true);
  await page.getByTestId('order-edit').click();
  await page.getByTestId('order-edit-crates').fill('7');
  await page.evaluate(() => sessionStorage.setItem('__noList', '1'));
  await refuseWrite(page, { store: 'customer_orders' });
  await page.getByTestId('order-edit-save').click();
  await expect(page.getByTestId('orders-list-failed')).toBeVisible();
  await expect(page.getByTestId('customer-order')).toHaveCount(0);
  await refuseWrite(page, undefined);
  await page.evaluate(() => sessionStorage.removeItem('__noList'));
  await page.getByTestId('order-crop-spinach').click();
  await page.getByTestId('order-crates').fill('3');
  await page.getByTestId('order-save').click();   // unread: this tap only reads the list again
  await expect(page.getByTestId('order-edit-crates')).toHaveValue('7');
});

test('server cancel: already cancelled in storage -> said «cancelled» (it is), the row not rewritten, the line shows it', async ({ page }) => {
  const errors = await open(page, true);
  const before = await underTheQuestion(page, 'cancel', { status: 'cancelled' });
  const ops = await queued(page);
  await confirm(page, 'cancel');
  await expect(page.getByTestId('order-change-done')).toBeVisible();
  await expect(page.getByTestId('save-failed')).toHaveCount(0);
  await expect(page.getByTestId('customer-order-cancelled')).toContainText('ακυρώθηκε');
  expect(await one(page)).toEqual(before);
  expect(await queued(page)).toBe(ops);
  expect(errors).toEqual([]);
});

test('server cancel: the crate count was changed in storage -> the cancel keeps it, the line shows it', async ({ page }) => {
  await open(page, true);
  await underTheQuestion(page, 'cancel', { crates_str: '20' });
  await confirm(page, 'cancel');
  await expect(page.getByTestId('order-change-done')).toBeVisible();
  await expect(page.getByTestId('save-failed')).toHaveCount(0);
  expect(await one(page)).toMatchObject({ crates_str: '20', status: 'cancelled' });
  await expect(page.getByTestId('customer-order-cancelled')).toContainText('20 κλούβες');
  await expect(page.getByTestId('customer-order-cancelled')).toContainText('ακυρώθηκε');
});

for (const kind of ['edit', 'cancel'] as const) {
  test(`server ${kind}: the stored order cannot be read -> nothing written from the screen's row, «something went wrong»`, async ({ page }) => {
    await page.addInitScript(() => { const get = IDBObjectStore.prototype.get; IDBObjectStore.prototype.get = function (...a: [IDBValidKey | IDBKeyRange]) { if (this.name === 'customer_orders' && sessionStorage.getItem('__noRow')) throw new DOMException('read refused by the test', 'UnknownError'); return get.apply(this, a); }; });
    const errors = await open(page, true);
    const before = await underTheQuestion(page, kind, {});
    await page.evaluate(() => sessionStorage.setItem('__noRow', '1'));
    await confirm(page, kind);
    await expect(page.getByTestId('save-failed')).toBeVisible();
    await expect(page.getByTestId('order-change-done')).toHaveCount(0);
    await expect(page.getByTestId('customer-order')).toContainText('12 κλούβες');
    expect(await one(page)).toEqual(before);
    expect(errors).toEqual([]);
  });

  test(`server ${kind}: an open order with another field changed in storage keeps that change`, async ({ page }) => {
    await open(page, true);
    await underTheQuestion(page, kind, { for_day: '2026-11-20' });
    await confirm(page, kind);
    await expect(page.getByTestId('order-change-done')).toBeVisible();
    expect(await one(page)).toMatchObject({ for_day: '2026-11-20', crates_str: kind === 'edit' ? '7' : '12', status: kind === 'edit' ? 'open' : 'cancelled' });
    const line = page.getByTestId(kind === 'edit' ? 'customer-order' : 'customer-order-cancelled');
    await expect(line).toContainText('20 Νοε');
    await expect(line).toContainText(kind === 'edit' ? '7 κλούβες' : '12 κλούβες');
  });

  test(`phone-only ${kind}: refused because the line is gone -> the same order typed again opens no old question`, async ({ page }) => {
    const errors = await open(page, false);
    await page.getByTestId(`order-${kind}`).click();
    const f = (await rowsOf<{ key: string; value: File }>(page, 'settings')).find((r) => r.key.startsWith('klouves_orders:'))!;
    await put(page, 'settings', { ...f, value: { ...f.value, days: {} } });
    await confirm(page, kind);
    await expect(page.getByTestId('save-failed')).toBeVisible();
    await expect(page.getByTestId('customer-order')).toHaveCount(0);
    await order(page);
    await expect(page.getByTestId('customer-order')).toHaveCount(1);
    await expect(page.getByTestId('order-cancel-yes')).toHaveCount(0);
    await expect(page.getByTestId('order-edit-save')).toHaveCount(0);
    await expect(page.getByTestId('order-edit')).toBeVisible();
    expect(errors).toEqual([]);
  });
}
