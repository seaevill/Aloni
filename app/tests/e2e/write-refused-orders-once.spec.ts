import { expect, test, type Page } from '@playwright/test';
import { iphone } from './helpers/iphone';
import { openCustomers } from './helpers/tabs';
import { setup } from './helpers/farm';
import { REFUSE_WRITE, refuseWrite, rowsOf } from './helpers/refuse-write';
import { REFUSE_READ, isInjectedRefusal, refuseRead } from './helpers/refuse-read';

// hata-143n: a customer's order is counted ONCE. The write goes through and the read-back that follows it (the list reload) is refused: the screen used to say «not saved», and a second tap added the crates
// again (phone-only path: the order is a SUM) or hit the same row (server path: a Dexie `add`). Now the order is saved, the screen says so, the form is empty, and a second tap has nothing to add.
// The partial success comes from the test side only (no app hook): only the READ of one store/key is refused, the write stays open. A resilience test is never retried.
test.describe.configure({ retries: 0 });
test.use({ viewport: { width: 375, height: 812 }, serviceWorkers: 'block' });

const failed = (page: Page) => page.getByTestId('save-failed');
// a tap while the previous save is still busy (the button is disabled until its read-back is done) is ignored by the app: wait until the button is enabled, so no test depends on how fast the previous save ended
const tap = async (page: Page): Promise<void> => { const b = page.getByTestId('order-save'); await expect(b).toBeEnabled(); await b.click(); };
// the crates typed for a customer sit under a client id `own:<id>` (the Demo's own sample orders are other clients)
const sumOf = async (page: Page): Promise<number[]> => (await rowsOf<{ key: string; value: { days?: Record<string, Record<string, Record<string, number>>> } }>(page, 'settings'))
  .filter((r) => r.key.startsWith('klouves_orders:')).flatMap((r) => Object.values(r.value.days ?? {}).flatMap((d) => Object.entries(d).filter(([client]) => client.startsWith('own:')).flatMap(([, c]) => Object.values(c))));

async function open(page: Page, server: boolean): Promise<string[]> {
  await page.addInitScript(REFUSE_WRITE); await page.addInitScript(REFUSE_READ);
  await page.clock.setFixedTime(new Date('2026-11-16T10:00:00Z'));
  const errors = await iphone(page);
  if (server) {   // a REAL farm (hata-165: the Demo farm keeps its records on the phone whatever was confirmed): the owner confirmed 0037, so customers and orders are SERVER rows
    await setup(page, false);
    await page.evaluate(() => new Promise<void>((ok) => { const r = indexedDB.open('aloni'); r.onsuccess = () => { const tx = r.result.transaction('settings', 'readwrite'); tx.objectStore('settings').put({ key: 'readiness', value: { migration: '0037' } }); tx.oncomplete = () => ok(); }; }));
    await page.reload();
    await page.locator('nav.tabs [data-tab="more"]').click();
  } else {   // the Demo farm: phone-only
    await page.getByTestId('empty-state').locator('button').nth(1).click();
    await expect(page.getByTestId('today-counts')).toBeVisible();
  }
  await openCustomers(page);
  await page.getByTestId('customer-add').click();
  await page.getByTestId('customer-name').fill('Μαρία Παπά');
  await page.getByTestId('customer-save').click();
  await page.getByTestId('customer').filter({ hasText: 'Μαρία Παπά' }).click();
  await page.getByTestId(server ? 'order-crop-spinach' : 'order-crop-parsley').click();   // the real farm has a spinach planting from `setup`
  return errors;
}
async function leave(page: Page, errors: string[]): Promise<void> { await page.goto('about:blank'); expect(errors).toEqual([]); }

test('phone-only order: the write passes and the read-back is refused -> saved, no «not saved», counted once; control: the next order adds on top', async ({ page }) => {
  const errors = await open(page, false);
  await page.getByTestId('order-crates').fill('12');
  await refuseRead(page, { store: 'settings', keyPrefix: 'customers:' });
  await tap(page);
  await expect(page.getByTestId('order-saved')).toBeVisible();
  await expect(failed(page)).toHaveCount(0);
  await expect(page.getByTestId('orders-list-failed')).toBeVisible();   // saved, but the list could not be read back: said, not a clean «saved»
  await expect(page.getByTestId('order-crates')).toHaveValue('');
  await refuseRead(page, undefined);
  await tap(page);                       // the second tap: nothing typed, nothing to add
  await expect(page.getByTestId('order-error')).toBeVisible();
  expect(await sumOf(page)).toEqual([12]);
  await page.getByTestId('order-crates').fill('3');                   // control: a NEW order is still added on top of the sum, the success path is as before
  await tap(page);
  await expect(page.getByTestId('order-saved')).toBeVisible();
  await expect(page.getByTestId('customer-order')).toContainText('15 κλούβες');
  expect(await sumOf(page)).toEqual([15]);
  await leave(page, errors);
});

test('phone-only order: the order file is written and the crop map is refused -> «not saved», and the next tap leaves the sum at 12, not 24', async ({ page }) => {
  const errors = await open(page, false);
  await page.getByTestId('order-crates').fill('12');
  await refuseWrite(page, { store: 'settings', keyPrefix: 'klouves_cropmap:' });
  await tap(page);
  await expect(failed(page)).toBeVisible();
  expect(await sumOf(page)).toEqual([]);                              // the order file and the crop map are ONE transaction: a refused map write leaves no half order
  await expect(page.getByTestId('order-crates')).toHaveValue('12');
  await refuseWrite(page, undefined);
  await tap(page);
  await expect(page.getByTestId('order-saved')).toBeVisible();
  expect(await sumOf(page)).toEqual([12]);
  await leave(page, errors);
});

test('phone-only order: the FIRST read-back (the order file) is refused -> a different order for the same client, crop and day is added to the stored 12 (15), not written over it; the list says it could not be read', async ({ page }) => {
  const errors = await open(page, false);
  await page.getByTestId('order-crates').fill('12');
  await refuseRead(page, { store: 'settings', keyPrefix: 'klouves_orders:', afterWrite: true });   // afterWrite: the read inside the write passes (it comes before the put); every read after the put is refused
  await tap(page);
  await expect(page.getByTestId('order-saved')).toBeVisible();
  await expect(page.getByTestId('orders-list-failed')).toBeVisible();
  await expect(page.getByTestId('customer-order')).toContainText('12 κλούβες');   // what was just written is in the list although the read-back failed, so there is no reason to type it again
  await refuseRead(page, undefined);
  await page.getByTestId('order-crates').fill('3');
  await tap(page);
  await expect(page.getByTestId('order-saved')).toBeVisible();
  expect(await sumOf(page)).toEqual([15]);                                // the sum comes from the stored 12, never from the stale empty list
  await expect(page.getByTestId('customer-order')).toContainText('15 κλούβες');
  await expect(page.getByTestId('orders-list-failed')).toHaveCount(0);
  await leave(page, errors);
});

// the phone-only list after a refused read-back shows what WAS written, so correct and cancel act on the true line (and, built from storage, can never act on an older one)
async function savedThenRefusedReadBack(page: Page, first: string, second: string): Promise<string[]> {
  const errors = await open(page, false);
  await page.getByTestId('order-crates').fill(first);
  await tap(page);
  await expect(page.getByTestId('customer-order')).toContainText(`${first} κλούβες`);
  // the list shows the first order BEFORE the save has ended: the form empties (`setCrates('')`) and the button frees only after the read-back. Typing the second order earlier lost it to that late empty (proven: the form then said «write a number»).
  await expect(page.getByTestId('order-saved')).toBeVisible(); await expect(page.getByTestId('order-crates')).toHaveValue(''); await expect(page.getByTestId('order-save')).toBeEnabled();
  await page.getByTestId('order-crates').fill(second);
  await refuseRead(page, { store: 'settings', keyPrefix: 'klouves_orders:', afterWrite: true });
  await tap(page);
  await expect(page.getByTestId('orders-list-failed')).toBeVisible();
  await refuseRead(page, undefined);
  await expect(page.getByTestId('customer-order')).toContainText(`${Number(first) + Number(second)} κλούβες`);
  expect(await sumOf(page)).toEqual([Number(first) + Number(second)]);
  return errors;
}

test('phone-only order: 5 saved, +3 saved with the read-back refused -> the list shows 8, and correcting it to 4 stores 4 (the person sees the 8 he corrects, nothing is lost unseen)', async ({ page }) => {
  const errors = await savedThenRefusedReadBack(page, '5', '3');
  await page.getByTestId('order-edit').click();
  await page.getByTestId('order-edit-crates').fill('4');
  await page.getByTestId('order-edit-save').click();
  await expect(page.getByTestId('customer-order')).toContainText('4 κλούβες');
  await expect(page.getByTestId('orders-list-failed')).toHaveCount(0);
  expect(await sumOf(page)).toEqual([4]);
  await leave(page, errors);
});

test('phone-only order: 5 saved, +3 saved with the read-back refused -> cancelling the listed 8 removes the whole line (8, as shown), not a stale 5', async ({ page }) => {
  const errors = await savedThenRefusedReadBack(page, '5', '3');
  await page.getByTestId('order-cancel').click();
  await page.getByTestId('order-cancel-yes').click();
  await expect(page.getByTestId('customer-order')).toHaveCount(0);
  expect(await sumOf(page)).toEqual([]);
  await leave(page, errors);
});

test('server order: the write passes and the read-back is refused -> saved, no «not saved», one row; control: the next order is a second row', async ({ page }) => {
  const errors = await open(page, true);
  await page.getByTestId('order-crates').fill('12');
  await refuseRead(page, { store: 'customers' });
  await tap(page);
  await expect(page.getByTestId('order-saved')).toBeVisible();
  await expect(failed(page)).toHaveCount(0);
  await expect(page.getByTestId('orders-list-failed')).toBeVisible();   // saved, but the list could not be read back: said, not a clean «saved»
  await expect(page.getByTestId('order-crates')).toHaveValue('');
  await refuseRead(page, undefined);
  await tap(page);                       // the second tap: nothing typed, nothing to add (it used to hit the same row and say «not saved»)
  await expect(page.getByTestId('order-error')).toBeVisible();
  expect((await rowsOf<{ crates_str: string }>(page, 'customer_orders')).map((r) => r.crates_str)).toEqual(['12']);
  await page.getByTestId('order-crates').fill('3');                   // control: a NEW order is a NEW row with its own id
  await tap(page);
  await expect(page.getByTestId('order-saved')).toBeVisible();
  await expect(page.getByTestId('customer-order')).toHaveCount(2);
  expect((await rowsOf<{ crates_str: string }>(page, 'customer_orders')).map((r) => r.crates_str).sort()).toEqual(['12', '3']);
  // the refused read of `customers` also reaches the other mounted screens that read the orders without a guard (not part of this item): only that injected refusal (a DOMException named UnknownError: Chromium prints «UnknownError: r», WebKit «Unhandled Promise Rejection: UnknownError: read refused by the test») may show up as a page error, any other error fails
  await page.goto('about:blank');
  expect(errors.filter((e) => !isInjectedRefusal(e))).toEqual([]);
});
