import { expect, test, type Page } from '@playwright/test';
import { iphone } from './helpers/iphone';
import { openCustomers } from './helpers/tabs';
import { setup } from './helpers/farm';
import { REFUSE_WRITE, refuseWrite, rowsOf } from './helpers/refuse-write';
import { REFUSE_READ, isInjectedRefusal, refuseRead } from './helpers/refuse-read';

// hata-193: a new customer is written ONCE. The write goes through and a read that follows it is refused: the screen said «not saved», and a second tap wrote the same person again under a new id.
// The partial success comes from the test side only (no app hook). A resilience test is never retried.
test.describe.configure({ retries: 0 });
test.use({ viewport: { width: 375, height: 812 }, serviceWorkers: 'block' });

// a second read refusal next to REFUSE_READ (which holds one store at a time): the look-up of one stored customer
const REFUSE_ROW_GET = `(() => { const get = IDBObjectStore.prototype.get; IDBObjectStore.prototype.get = function (key) { if (this.name === 'customers' && sessionStorage.getItem('__refuseRowGet')) throw new DOMException('read refused by the test', 'UnknownError'); return get.apply(this, arguments); }; })();`;

async function open(page: Page, server: boolean): Promise<string[]> {
  await page.addInitScript(REFUSE_READ); await page.addInitScript(REFUSE_WRITE); await page.addInitScript(REFUSE_ROW_GET);
  await page.clock.setFixedTime(new Date('2026-11-16T10:00:00Z'));
  const errors = await iphone(page);
  if (server) {   // a REAL farm whose owner confirmed 0037: customers are SERVER rows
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
  return errors;
}
/** What the screen says once a try has ended: `not-saved` is the form's own band, `list-unread` the list's (the same words, `state.error`: only the test id tells them apart), `clean` neither. */
async function answer(page: Page): Promise<'not-saved' | 'list-unread' | 'clean'> {
  await expect(page.getByTestId('save-failed').or(page.getByTestId('customers'))).toBeVisible();
  if (await page.getByTestId('save-failed').isVisible()) return 'not-saved';
  return (await page.getByTestId('customers-list-failed').isVisible()) ? 'list-unread' : 'clean';
}
/** Tap save and, while the form is still there, tap again (the person's second try, the refusal still on); then lift the refusal. Returns what the screen said after each try. */
async function tries(page: Page): Promise<string[]> {
  const save = page.getByTestId('customer-save');
  await save.click();
  const said = [await answer(page)];
  if (said[0] === 'not-saved') { await expect(save).toBeEnabled(); await save.click(); said.push(await answer(page)); }
  await refuseRead(page, undefined);
  return said;
}
const names = async (page: Page): Promise<string[]> => (await rowsOf<{ name: string }>(page, 'customers')).map((r) => r.name);
async function leave(page: Page, errors: string[]): Promise<void> { await page.goto('about:blank'); expect(errors.filter((e) => !isInjectedRefusal(e))).toEqual([]); }

test('server: the customer is written and the list read-back is refused -> one row, no «not saved», shown with «something went wrong»', async ({ page }) => {
  const errors = await open(page, true);
  await refuseRead(page, { store: 'customers' });
  const said = await tries(page);
  expect({ rows: await names(page), said }).toEqual({ rows: ['Μαρία Παπά'], said: ['list-unread'] });
  await expect(page.getByTestId('customer')).toHaveText(/Μαρία Παπά/);   // what was written is shown at once
  await page.getByTestId('customer-add').click();                        // control: the NEXT customer is a second row, and a good read-back clears the message
  await page.getByTestId('customer-name').fill('Νίκος');
  await page.getByTestId('customer-save').click();
  await expect(page.getByTestId('customer')).toHaveCount(2);
  await expect(page.getByTestId('customers-list-failed')).toHaveCount(0);
  expect((await names(page)).sort()).toEqual(['Μαρία Παπά', 'Νίκος'].sort());
  await leave(page, errors);
});

test('server: the write lands and the read inside it (the sync counters) is refused -> saved, one row, no «not saved»', async ({ page }) => {
  const errors = await open(page, true);
  await refuseRead(page, { store: 'outbox', afterWrite: true });
  const said = await tries(page);
  expect({ rows: await names(page), tries: said.length }).toEqual({ rows: ['Μαρία Παπά'], tries: 1 });
  expect(said[0]).not.toBe('not-saved');
  await leave(page, errors);
});

test('phone-only: the read-back is refused -> saved, and the next customer does not write over it', async ({ page }) => {
  const errors = await open(page, false);
  await refuseRead(page, { store: 'settings', keyPrefix: 'customers:', afterWrite: true });
  expect(await tries(page)).toEqual(['list-unread']);
  await page.getByTestId('customer-add').click();
  await page.getByTestId('customer-name').fill('Νίκος');
  await page.getByTestId('customer-save').click();
  await expect(page.getByTestId('customers')).toBeVisible();
  const stored = (await rowsOf<{ key: string; value: { name: string }[] }>(page, 'settings')).filter((r) => r.key.startsWith('customers:')).flatMap((r) => r.value.map((c) => c.name));
  expect(stored.filter((n) => n === 'Μαρία Παπά' || n === 'Νίκος')).toEqual(['Μαρία Παπά', 'Νίκος']);
  await leave(page, errors);
});

test('server: the write itself is refused -> «not saved», the form keeps the name, no row; the next tap writes one row', async ({ page }) => {
  const errors = await open(page, true);
  await refuseWrite(page, { store: 'customers' });
  await page.getByTestId('customer-save').click();
  expect(await answer(page)).toBe('not-saved');
  await expect(page.getByTestId('customer-name')).toHaveValue('Μαρία Παπά');
  expect(await names(page)).toEqual([]);
  await refuseWrite(page, undefined);
  await page.getByTestId('customer-save').click();
  await expect(page.getByTestId('customer')).toHaveCount(1);
  expect(await names(page)).toEqual(['Μαρία Παπά']);
  await leave(page, errors);
});

test('server: written, but neither the counters nor the row can be read -> «not saved»; a changed name is not taken for written; the same name is, once', async ({ page }) => {
  const errors = await open(page, true);
  const save = page.getByTestId('customer-save');
  await refuseRead(page, { store: 'outbox', afterWrite: true });
  await page.evaluate(() => sessionStorage.setItem('__refuseRowGet', '1'));
  await save.click();
  expect(await answer(page)).toBe('not-saved');   // nothing can tell that it was written
  await refuseRead(page, undefined);
  await page.evaluate(() => sessionStorage.removeItem('__refuseRowGet'));
  await page.getByTestId('customer-name').fill('Μαρία Παππά');
  await expect(save).toBeEnabled(); await save.click();
  await expect(save).toBeEnabled();
  expect(await answer(page)).toBe('not-saved');   // the correction is NOT stored, so it is not reported as saved
  expect(await names(page)).toEqual(['Μαρία Παπά']);
  await page.getByTestId('customer-name').fill('Μαρία Παπά');
  await save.click();
  await expect(page.getByTestId('customer')).toHaveCount(1);
  expect(await names(page)).toEqual(['Μαρία Παπά']);   // one id per form: the later taps never made a second row
  await leave(page, errors);
});
