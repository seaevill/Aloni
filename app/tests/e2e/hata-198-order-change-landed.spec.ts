import { expect, test, type Page } from '@playwright/test';
import { iphone } from './helpers/iphone';
import { openCustomers } from './helpers/tabs';
import { setup } from './helpers/farm';
import { REFUSE_WRITE, refuseWrite, rowsOf } from './helpers/refuse-write';
import { REFUSE_READ, isInjectedRefusal, refuseRead } from './helpers/refuse-read';

// hata-198 (hata-197's way, for a change of a server order): `put` can reject AFTER the correction / cancel landed (the sync counters are read next): the screen said «not saved» and kept the old line.
// The refusal comes from the test side only (no app hook). A resilience test is never retried.
test.describe.configure({ retries: 0 });
test.use({ viewport: { width: 375, height: 812 }, serviceWorkers: 'block' });

// `__noList`: every read of the order list is refused (each refusal is counted in `window.__listRefused`). `__noRow`: the READ-BACK of one stored order is refused (hata-201: the read inside the write's own read-write transaction stays open). `__twist` ([field, value]): the next order write stores that field differently from what the app sent, so the row read back is not this change.
const ORDERS_HOOKS = `(() => {
  const get = IDBObjectStore.prototype.get;
  IDBObjectStore.prototype.get = function () { if (this.name === 'customer_orders' && this.transaction.mode === 'readonly' && sessionStorage.getItem('__noRow')) throw new DOMException('read refused by the test', 'UnknownError'); return get.apply(this, arguments); };
  for (const [proto, m] of [[IDBObjectStore.prototype, 'getAll'], [IDBObjectStore.prototype, 'openCursor'], [IDBIndex.prototype, 'getAll'], [IDBIndex.prototype, 'openCursor']]) {
    const orig = proto[m]; proto[m] = function () { if ((this.objectStore ?? this).name === 'customer_orders' && sessionStorage.getItem('__noList')) { window.__listRefused = (window.__listRefused || 0) + 1; throw new DOMException('read refused by the test', 'UnknownError'); } return orig.apply(this, arguments); };
  }
  const put = IDBObjectStore.prototype.put;
  IDBObjectStore.prototype.put = function (value, ...rest) { const t = JSON.parse(sessionStorage.getItem('__twist') || 'null'); return put.call(this, t && this.name === 'customer_orders' ? { ...value, [t[0]]: t[1] } : value, ...rest); };
})();`;
const flag = (page: Page, name: string, value: string | undefined): Promise<void> => page.evaluate(([n, v]) => (v === undefined ? sessionStorage.removeItem(n as string) : sessionStorage.setItem(n as string, v)), [name, value] as const);

const refusedReads = (page: Page): Promise<number> => page.evaluate(() => (window as unknown as { __listRefused?: number }).__listRefused ?? 0);

type Order = Record<string, unknown> & { id: string; crates_str: string; status: string };
const orders = (page: Page): Promise<Order[]> => rowsOf<Order>(page, 'customer_orders');
const stored = async (page: Page): Promise<string[]> => (await orders(page)).map((r) => `${r.crates_str} ${r.status}`);

/** A REAL farm whose owner confirmed 0037 (orders are SERVER rows), one customer, his page open with one spinach order of 12; the clock then moves on, so a change has its own time. */
async function open(page: Page): Promise<string[]> {
  await page.addInitScript(REFUSE_READ); await page.addInitScript(REFUSE_WRITE); await page.addInitScript(ORDERS_HOOKS);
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
  await page.getByTestId('order-crop-spinach').click();
  await page.getByTestId('order-crates').fill('12');
  await page.getByTestId('order-save').click();
  await expect(page.getByTestId('order-saved')).toBeVisible();
  await page.clock.setFixedTime(new Date('2026-11-16T11:00:00Z'));
  return errors;
}

type Change = 'correct' | 'cancel';
const button = (page: Page, c: Change) => page.getByTestId(c === 'correct' ? 'order-edit-save' : 'order-cancel-yes');
async function ask(page: Page, c: Change, crates = '7'): Promise<void> {
  await page.getByTestId(c === 'correct' ? 'order-edit' : 'order-cancel').click();
  if (c === 'correct') await page.getByTestId('order-edit-crates').fill(crates);
}
const failed = async (page: Page): Promise<void> => {
  await expect(page.getByTestId('save-failed')).toBeVisible();
  await expect(page.getByTestId('order-change-done')).toHaveCount(0);
};
const done = async (page: Page): Promise<void> => {
  await expect(page.getByTestId('order-change-done')).toBeVisible();
  await expect(page.getByTestId('save-failed')).toHaveCount(0);
};
/** What the list on the page shows after the change. */
async function shows(page: Page, c: Change): Promise<void> {
  if (c === 'correct') await expect(page.getByTestId('customer-order')).toContainText('7 κλούβες');
  else { await expect(page.getByTestId('customer-order-cancelled')).toContainText('12 κλούβες'); await expect(page.getByTestId('customer-order')).toHaveCount(0); }
}
const after = (c: Change): string[] => [c === 'correct' ? '7 open' : '12 cancelled'];
async function leave(page: Page, errors: string[]): Promise<void> { await page.goto('about:blank'); expect(errors.filter((e) => !isInjectedRefusal(e))).toEqual([]); }

for (const c of ['correct', 'cancel'] as const) {
  test(`${c}: the write lands and the read inside it is refused -> said done, the list shows it, one row`, async ({ page }) => {
    const errors = await open(page);
    await ask(page, c);
    await refuseRead(page, { store: 'outbox', afterWrite: true });
    await button(page, c).click();
    await done(page);
    await shows(page, c);
    await refuseRead(page, undefined);
    expect(await stored(page)).toEqual(after(c));
    await leave(page, errors);
  });

  test(`${c}: written but not readable back -> «not saved», the list still shows the stored row; the next tap says done`, async ({ page }) => {
    const errors = await open(page);
    await ask(page, c);
    await refuseRead(page, { store: 'outbox', afterWrite: true });
    await flag(page, '__noRow', '1');
    await button(page, c).click();
    await failed(page);
    await shows(page, c);
    await refuseRead(page, undefined); await flag(page, '__noRow', undefined);
    await button(page, c).click();
    await done(page);
    await shows(page, c);
    expect(await stored(page)).toEqual(after(c));
    await leave(page, errors);
  });

  test(`${c}: the write itself is refused -> «not saved», the row and the list are unchanged; the next tap changes it`, async ({ page }) => {
    const errors = await open(page);
    await ask(page, c);
    await refuseWrite(page, { store: 'customer_orders' });
    await button(page, c).click();
    await failed(page);
    await expect(page.getByTestId('customer-order')).toContainText('12 κλούβες');
    expect(await stored(page)).toEqual(['12 open']);
    await refuseWrite(page, undefined);
    await button(page, c).click();
    await done(page);
    await shows(page, c);
    expect(await stored(page)).toEqual(after(c));
    await leave(page, errors);
  });

  // one test per compared field: a row read back that differs in ONE of them is not this change
  for (const [field, other] of [['customer_id', 'other'], ['crop_id', 'other'], ['crates_str', '9'], ['for_day', '2026-11-30'], ['status', 'sent'], ['deleted_at', '2026-11-16T10:00:00.000Z'], ['updated_at', '2026-11-16T10:00:00.000Z']] as const) {
    test(`${c}: a stored row that differs in ${field} is not taken for this change`, async ({ page }) => {
      const errors = await open(page);
      await ask(page, c);
      await refuseRead(page, { store: 'outbox', afterWrite: true });
      await flag(page, '__twist', JSON.stringify([field, other]));
      await button(page, c).click();
      await expect(page.getByTestId('save-failed').or(page.getByTestId('orders-list-failed')).or(page.getByTestId('customer-orders-none')).first()).toBeVisible();
      await expect(page.getByTestId('order-change-done')).toHaveCount(0);
      await leave(page, errors);
    });
  }
}

test('the same number typed again and the write refused -> «not saved» (the stored row is the old one)', async ({ page }) => {
  const errors = await open(page);
  await ask(page, 'correct', '12');
  await refuseWrite(page, { store: 'customer_orders' });
  await button(page, 'correct').click();
  await failed(page);
  await leave(page, errors);
});

// bekçi #1531 note 3: with the stored orders unread the page cannot show that the order is already there, so typing it again wrote a second row
test('order list unreadable, leave the page, the same order typed again -> no second row; readable again -> the list is shown first', async ({ page }) => {
  const errors = await open(page);
  const type = async (): Promise<void> => { await page.getByTestId('order-crop-spinach').click(); await page.getByTestId('order-crates').fill('12'); };
  const reenter = async (): Promise<void> => { await page.getByTestId('customer-back').click(); await page.getByTestId('customer').filter({ hasText: 'Μαρία Παπά' }).click(); };
  const tap = async (): Promise<void> => { const b = page.getByTestId('order-save'); await b.click(); await expect(b).toBeEnabled(); };
  await flag(page, '__noList', '1');
  await reenter();
  await expect(page.getByTestId('orders-list-failed')).toBeVisible();
  const refusedBefore = await refusedReads(page);
  await type(); await tap();
  await expect(page.getByTestId('save-failed')).toBeVisible();
  // q-3q: that tap makes TWO reads of the list, the tap's own read-back and the screen's re-read, which starts a frame or more later. Lifting the refusal before the second one let it succeed: the list showed by itself and the next tap wrote a second order.
  await expect.poll(async () => (await refusedReads(page)) - refusedBefore).toBeGreaterThanOrEqual(2);
  await expect(page.getByTestId('order-saved')).toHaveCount(0);
  await expect(page.getByTestId('order-crates')).toHaveValue('12');
  await flag(page, '__noList', undefined);
  expect(await stored(page)).toEqual(['12 open']);
  await tap();   // readable again, the screen not yet: this tap reads the list and shows it, writes nothing
  await expect(page.getByTestId('customer-order')).toHaveCount(1);
  expect(await stored(page)).toEqual(['12 open']);
  await tap();   // control: with the stored order on screen a second one is the owner's choice
  await expect(page.getByTestId('order-saved')).toBeVisible();
  await expect(page.getByTestId('customer-order')).toHaveCount(2);
  expect(await stored(page)).toEqual(['12 open', '12 open']);
  await leave(page, errors);
});
