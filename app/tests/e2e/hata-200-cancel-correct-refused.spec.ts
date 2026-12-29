import { expect, test, type Page } from '@playwright/test';
import { iphone } from './helpers/iphone';
import { openCustomers } from './helpers/tabs';
import { setup } from './helpers/farm';
import { rowsOf } from './helpers/refuse-write';

// hata-200: (1) phone-only orders: the cancel question stays open while the stored order file changes under it (another tab, or the one-time move to the server tables). `changeLocalOrder` then writes nothing,
// and the screen said «cancelled». (2) server orders: a correction of an order that is no longer `open` said «write the number of crates». Test side only: the stored data is changed directly (no app hook).
test.use({ viewport: { width: 375, height: 812 }, serviceWorkers: 'block' });

type Line = { d: string; client: string; product: string };
type File = { days: Record<string, Record<string, Record<string, number>>>; cancelled?: Array<Line & { n: number }> };
type Order = Record<string, unknown> & { id: string; crates_str: string; status: string };

/** A REAL farm, one customer, his page open with one spinach order of 12. `server`: the owner confirmed 0037, so orders are SERVER rows; otherwise they are sums in this phone's order file. */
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
  await order(page, 'spinach', '12');
  await page.clock.setFixedTime(new Date('2026-11-16T11:00:00Z'));
  return errors;
}
async function order(page: Page, crop: string, crates: string): Promise<void> {
  await page.getByTestId(`order-crop-${crop}`).click();
  await page.getByTestId('order-crates').fill(crates);
  await page.getByTestId('order-save').click();
  await expect(page.getByTestId('order-saved')).toBeVisible();
}

const fileOf = async (page: Page): Promise<{ key: string; value: File }> => (await rowsOf<{ key: string; value: File }>(page, 'settings')).find((r) => r.key.startsWith('klouves_orders:'))!;
const put = (page: Page, store: string, row: unknown): Promise<void> => page.evaluate(([s, r]) => new Promise<void>((ok) => { const q = indexedDB.open('aloni'); q.onsuccess = () => { const tx = q.result.transaction(s as string, 'readwrite'); tx.objectStore(s as string).put(r); tx.oncomplete = () => { q.result.close(); ok(); }; }; }), [store, row] as const);

/** The stored file loses the line (as after the move to the server tables); `into`: it is also added to `cancelled` (as a cancel in another tab leaves it). */
async function takeOut(page: Page, into: boolean): Promise<void> {
  const f = await fileOf(page);
  const [d, byClient] = Object.entries(f.value.days)[0]!;
  const [client, items] = Object.entries(byClient)[0]!;
  const [product, n] = Object.entries(items)[0]!;
  const value: File = { ...f.value, days: {}, ...(into ? { cancelled: [...(f.value.cancelled ?? []), { d, client, product, n }] } : {}) };
  await put(page, 'settings', { ...f, value });
}

for (const mode of ['gone', 'gone, with an earlier cancel of the same line'] as const) {
  test(`phone-only cancel, the line is ${mode} -> not said «cancelled», «something went wrong», the list is read again`, async ({ page }) => {
    const errors = await open(page, false);
    if (mode !== 'gone') {                                        // cancel it once through the app, then order the same crop for the same day again
      await page.getByTestId('order-cancel').click();
      await page.getByTestId('order-cancel-yes').click();
      await expect(page.getByTestId('order-change-done')).toBeVisible();
      await order(page, 'spinach', '12');
    }
    const cancelledLines = await page.getByTestId('customer-order-cancelled').count();
    await page.getByTestId('order-cancel').click();
    await takeOut(page, false);
    const before = await fileOf(page);
    await page.getByTestId('order-cancel-yes').click();
    await expect(page.getByTestId('save-failed').or(page.getByTestId('order-change-done'))).toBeVisible();
    await expect(page.getByTestId('save-failed')).toBeVisible();
    await expect(page.getByTestId('order-change-done')).toHaveCount(0);
    await expect(page.getByTestId('customer-order')).toHaveCount(0);
    await expect(page.getByTestId('customer-order-cancelled')).toHaveCount(cancelledLines);
    expect(await fileOf(page)).toEqual(before);
    expect(errors).toEqual([]);
  });
}

test('after that refusal, the question of ANOTHER order opens without the old «something went wrong»', async ({ page }) => {
  await open(page, false);
  await order(page, 'rocket', '4');
  const rocket = page.getByTestId('customer-order').filter({ hasText: 'Ρόκα' });
  await page.getByTestId('customer-order').filter({ hasText: 'Σπανάκι' }).getByTestId('order-cancel').click();
  const f = await fileOf(page);
  const [d, byClient] = Object.entries(f.value.days)[0]!;
  const [client, items] = Object.entries(byClient)[0]!;
  await put(page, 'settings', { ...f, value: { ...f.value, days: { [d]: { [client]: Object.fromEntries(Object.entries(items).filter(([p]) => !p.includes('spinach'))) } } } });
  await page.getByTestId('order-cancel-yes').click();
  await expect(page.getByTestId('save-failed')).toBeVisible();
  await rocket.getByTestId('order-cancel').click();
  await expect(rocket.getByTestId('order-cancel-yes')).toBeVisible();
  await expect(page.getByTestId('save-failed')).toHaveCount(0);
});

test('phone-only cancel, already cancelled elsewhere -> said «cancelled» (it is), the file is not rewritten', async ({ page }) => {
  const errors = await open(page, false);
  await page.getByTestId('order-cancel').click();
  await takeOut(page, true);
  const before = await fileOf(page);
  await page.getByTestId('order-cancel-yes').click();
  await expect(page.getByTestId('order-change-done')).toBeVisible();
  await expect(page.getByTestId('save-failed')).toHaveCount(0);
  await expect(page.getByTestId('customer-order')).toHaveCount(0);
  await expect(page.getByTestId('customer-order-cancelled')).toHaveCount(1);
  expect(await fileOf(page)).toEqual(before);
  expect(errors).toEqual([]);
});

/** The correction form is open; the stored order then gets `status` (as a pull would write it) and the list is read again (a second order saved on the same page). */
async function changedUnderTheForm(page: Page, status: 'sent' | 'cancelled', typed: string): Promise<Order> {
  await page.getByTestId('order-edit').click();
  await page.getByTestId('order-edit-crates').fill(typed);
  const [row] = await rowsOf<Order>(page, 'customer_orders');
  const next = { ...row!, status };
  await put(page, 'customer_orders', next);
  await order(page, 'spinach', '3');
  await expect(page.getByTestId(status === 'sent' ? 'customer-order' : 'customer-order-cancelled').filter({ hasText: '12 κλούβες' })).toContainText(status === 'sent' ? 'στάλθηκε' : 'ακυρώθηκε');
  return next;
}

for (const status of ['sent', 'cancelled'] as const) {
  test(`server correction of an order that became «${status}» -> «something went wrong», not the crate-number text; nothing written`, async ({ page }) => {
    const errors = await open(page, true);
    const before = await changedUnderTheForm(page, status, '7');
    await page.getByTestId('order-edit-save').click();
    await expect(page.getByTestId('save-failed').or(page.getByTestId('order-edit-error'))).toBeVisible();
    await expect(page.getByTestId('save-failed')).toBeVisible();
    await expect(page.getByTestId('order-edit-error')).toHaveCount(0);
    await expect(page.getByTestId('order-change-done')).toHaveCount(0);
    expect((await rowsOf<Order>(page, 'customer_orders')).find((r) => r.id === before.id)).toEqual(before);
    expect(errors).toEqual([]);
  });
}

test('server correction: the crate-number text of an earlier tap goes away when the order is no longer open', async ({ page }) => {
  await open(page, true);
  await page.getByTestId('order-edit').click();
  await page.getByTestId('order-edit-crates').fill('-1');
  await page.getByTestId('order-edit-save').click();
  await expect(page.getByTestId('order-edit-error')).toBeVisible();        // still open: a wrong number is said as a wrong number
  await expect(page.getByTestId('save-failed')).toHaveCount(0);
  const [row] = await rowsOf<Order>(page, 'customer_orders');
  await put(page, 'customer_orders', { ...row!, status: 'sent' });
  await order(page, 'spinach', '3');
  await page.getByTestId('order-edit-save').first().click();
  await expect(page.getByTestId('save-failed')).toBeVisible();
  await expect(page.getByTestId('order-edit-error')).toHaveCount(0);
});

// bekçi note on PR 1537: the same answer («the line is not there») on the phone-only CORRECTION also said «write the number of crates».
test('phone-only correction, the line is gone -> «something went wrong», not the crate-number text; the list is read again, the file is not rewritten', async ({ page }) => {
  const errors = await open(page, false);
  await page.getByTestId('order-edit').click();
  await page.getByTestId('order-edit-crates').fill('7');
  await takeOut(page, false);
  const before = await fileOf(page);
  await page.getByTestId('order-edit-save').click();
  await expect(page.getByTestId('save-failed').or(page.getByTestId('order-edit-error'))).toBeVisible();
  await expect(page.getByTestId('save-failed')).toBeVisible();
  await expect(page.getByTestId('order-edit-error')).toHaveCount(0);
  await expect(page.getByTestId('order-change-done')).toHaveCount(0);
  await expect(page.getByTestId('customer-order')).toHaveCount(0);
  expect(await fileOf(page)).toEqual(before);
  expect(errors).toEqual([]);
});

test('phone-only correction with a wrong number on a line that is there -> still the crate-number text', async ({ page }) => {
  await open(page, false);
  await page.getByTestId('order-edit').click();
  await page.getByTestId('order-edit-crates').fill('-1');
  await page.getByTestId('order-edit-save').click();
  await expect(page.getByTestId('order-edit-error')).toBeVisible();
  await expect(page.getByTestId('save-failed')).toHaveCount(0);
});
