import { expect, test, type Page } from '@playwright/test';
import { iphone } from './helpers/iphone';
import { openCustomers } from './helpers/tabs';
import { setup } from './helpers/farm';
import { rowsOf } from './helpers/refuse-write';

// hata-195: a refused new customer (note over 2000 characters) closed the form as if saved: nothing written, nothing said, the typed text gone.
test.use({ viewport: { width: 375, height: 812 }, serviceWorkers: 'block' });

async function open(page: Page, server: boolean): Promise<string[]> {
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
  await page.getByTestId('customer-phone').fill('6900000000');
  return errors;
}
/** Past the box's own limit: the value is set from script (`fill` is cut at maxlength), then the app is told. */
const force = (page: Page, value: string): Promise<void> => page.getByTestId('customer-note').evaluate((el, v) => { (el as HTMLInputElement).value = v; el.dispatchEvent(new Event('input', { bubbles: true })); }, value);
const notes = async (page: Page): Promise<string[]> => (await rowsOf<{ note?: string }>(page, 'customers')).map((r) => r.note ?? '');

test('a refused customer is said: the form stays with what was typed, no row; shortened, it is written once', async ({ page }) => {
  const errors = await open(page, true);
  const long = 'α'.repeat(2001);
  await force(page, long);
  const save = page.getByTestId('customer-save');
  await save.click();
  await expect(save.and(page.locator(':enabled')).or(page.getByTestId('customers'))).toBeVisible();   // the try has ended, either way
  await expect(page.getByTestId('customer-new')).toBeVisible();
  await expect(page.getByTestId('save-failed')).toHaveText('Κάτι πήγε στραβά. Δοκιμάστε ξανά.');
  await expect(page.getByTestId('customer-name')).toHaveValue('Μαρία Παπά');
  await expect(page.getByTestId('customer-phone')).toHaveValue('6900000000');
  await expect(page.getByTestId('customer-note')).toHaveValue(long);
  expect(await notes(page)).toEqual([]);
  expect(await rowsOf(page, 'outbox').then((o) => o.filter((r) => JSON.stringify(r).includes('Μαρία')))).toEqual([]);
  await page.getByTestId('customer-note').fill('πρωί');
  await save.click();
  await expect(page.getByTestId('customer')).toHaveCount(1);
  expect(await notes(page)).toEqual(['πρωί']);
  expect(errors).toEqual([]);
});

test('the note box stops at 2000 characters and that note is saved', async ({ page }) => {
  const errors = await open(page, true);
  const note = page.getByTestId('customer-note');
  await note.fill('α'.repeat(2001));
  await expect(note).toHaveValue('α'.repeat(2000));
  await page.getByTestId('customer-save').click();
  await expect(page.getByTestId('customer')).toHaveCount(1);
  expect(await notes(page)).toEqual(['α'.repeat(2000)]);
  expect(errors).toEqual([]);
});

test('the limit is on the trimmed note: 2000 characters between spaces are saved', async ({ page }) => {
  const errors = await open(page, true);
  await force(page, `  ${'α'.repeat(2000)}  `);
  await page.getByTestId('customer-save').click();
  await expect(page.getByTestId('customer')).toHaveCount(1);
  expect(await notes(page)).toEqual(['α'.repeat(2000)]);
  expect(errors).toEqual([]);
});

test('the phone-only path refuses nothing new: a long note already in the box is still written', async ({ page }) => {
  const errors = await open(page, false);
  await force(page, 'α'.repeat(2001));
  await page.getByTestId('customer-save').click();
  await expect(page.getByTestId('customer')).toHaveCount(1);
  const kept = await rowsOf<{ key: string; value: { name: string; note: string }[] }>(page, 'settings').then((s) => s.filter((r) => r.key.startsWith('customers:')).flatMap((r) => r.value));
  expect(kept.map((c) => [c.name, c.note.length])).toContainEqual(['Μαρία Παπά', 2001]);
  expect(errors).toEqual([]);
});
