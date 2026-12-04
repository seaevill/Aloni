import { expect, test, type Page } from '@playwright/test';
import { iphone } from './helpers/iphone';
import { setup } from './helpers/farm';
import { goTab, openCustomers } from './helpers/tabs';
import { REFUSE_WRITE, refuseWrite, rowsOf } from './helpers/refuse-write';

// hata-143d: money, customers and the report/receipt photo. A REFUSED write used to end as an uncaught rejection (money, customers: no message; the photo: the result was read as «no id» and the picture silently dropped).
// Now the form or sheet stays, what was typed stays, the existing «Κάτι πήγε στραβά. Δοκιμάστε ξανά.» is shown, nothing is written, and the next tap writes exactly once.
// The refusal comes from the test side only (no app hook): ONLY puts of one object store / one settings key are refused; reads stay open. A resilience test is never retried.
test.describe.configure({ retries: 0 });
test.use({ viewport: { width: 375, height: 812 }, serviceWorkers: 'block' });

const failed = (page: Page) => page.getByTestId('save-failed');
const PIXEL = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64');
async function leave(page: Page, errors: string[]): Promise<void> { await page.goto('about:blank'); expect(errors).toEqual([]); }
async function demo(page: Page): Promise<string[]> {
  await page.addInitScript(REFUSE_WRITE);
  await page.clock.setFixedTime(new Date('2026-11-16T10:00:00Z'));
  const errors = await iphone(page);
  await page.getByTestId('empty-state').locator('button').nth(1).click();
  await expect(page.getByTestId('today-counts')).toBeVisible();
  return errors;
}
async function openMoney(page: Page): Promise<void> { await page.locator('nav.tabs [data-tab="more"]').click(); await page.getByTestId('open-money').click(); }
const net = (page: Page) => page.getByTestId('money-total').locator('.ds-bignum-value');

test('money: a refused new entry keeps the form and the typed amount, says so, writes nothing; the next tap writes exactly once', async ({ page }) => {
  const errors = await demo(page);
  await openMoney(page);
  await expect(net(page)).toHaveText('292,60 €');
  await expect(page.getByTestId('money-entry').first()).toBeVisible();
  const entries = await page.getByTestId('money-entry').count();
  await page.getByTestId('money-add-out').click();
  await page.getByTestId('money-amount').fill('45,50');
  await page.getByTestId('money-cat-fuel').click();
  await refuseWrite(page, { store: 'settings', keyPrefix: 'money:' });
  await page.getByTestId('money-save').click();
  await expect(failed(page)).toBeVisible();
  await expect(page.getByTestId('money-amount')).toHaveValue('45,50');
  await expect(page.getByTestId('money-save')).toBeEnabled();
  await refuseWrite(page, undefined);
  await page.getByTestId('money-save').click();
  await expect(net(page)).toHaveText('247,10 €');
  await expect(page.getByTestId('money-entry')).toHaveCount(entries + 1);
  await leave(page, errors);
});

test('money: a refused cancel keeps the sheet open and says so; the next tap cancels exactly once', async ({ page }) => {
  const errors = await demo(page);
  await openMoney(page);
  await expect(page.getByTestId('money-entry').first()).toBeVisible();
  const entries = await page.getByTestId('money-entry').count();
  await page.getByTestId('money-entry').first().click();
  await refuseWrite(page, { store: 'settings', keyPrefix: 'money:' });
  await page.getByTestId('money-cancel').click();
  await expect(failed(page)).toBeVisible();
  await expect(page.getByTestId('money-sheet')).toBeVisible();
  await expect(net(page)).toHaveText('292,60 €');
  await refuseWrite(page, undefined);
  await page.getByTestId('money-cancel').click();
  await expect(page.getByTestId('money-entry')).toHaveCount(entries - 1);
  await leave(page, errors);
});

test('money: a refused «Πληρώθηκε» keeps the sheet open and the sale unpaid; the next tap settles it', async ({ page }) => {
  const errors = await demo(page);
  await page.locator('nav.tabs [data-tab="more"]').click();
  await openCustomers(page);
  await page.getByTestId('customer-add').click();
  await page.getByTestId('customer-name').fill('Μαρία Παπά');
  await page.getByTestId('customer-save').click();
  await page.getByTestId('customers-back').click();
  await page.locator('nav.tabs [data-tab="more"]').click();
  await page.getByTestId('open-money').click();
  await page.getByTestId('money-add-in').click();
  await page.getByTestId('money-amount').fill('100');
  await page.getByTestId('money-cat-sale').click();
  await page.getByTestId('money-customer').filter({ hasText: 'Μαρία Παπά' }).click();
  await page.getByTestId('money-owed-toggle').click();
  await page.getByTestId('money-save').click();
  await expect(page.getByTestId('money-owed')).toBeVisible();
  await page.getByTestId('money-entry').filter({ hasText: '100,00' }).click();
  await refuseWrite(page, { store: 'settings', keyPrefix: 'money:' });
  await page.getByTestId('money-settle').click();
  await expect(failed(page)).toBeVisible();
  await expect(page.getByTestId('money-sheet')).toBeVisible();
  await refuseWrite(page, undefined);
  await page.getByTestId('money-settle').click();
  await expect(page.getByTestId('money-owed')).toHaveCount(0);
  await leave(page, errors);
});

test('customers: a refused new customer keeps the typed name and phone, says so; the next tap adds exactly one', async ({ page }) => {
  const errors = await demo(page);
  await page.locator('nav.tabs [data-tab="more"]').click();
  await openCustomers(page);
  await expect(page.getByTestId('customer').or(page.getByTestId('customers-none')).or(page.getByTestId('customer-imported')).first()).toBeVisible();   // q-2p: the list is read after the screen opens; count it once it has settled
  const before = await page.getByTestId('customer').count();
  await page.getByTestId('customer-add').click();
  await page.getByTestId('customer-name').fill('Μαρία Παπά');
  await page.getByTestId('customer-phone').fill('6900000000');
  await refuseWrite(page, { store: 'settings', keyPrefix: 'customers:' });
  await page.getByTestId('customer-save').click();
  await expect(failed(page)).toBeVisible();
  await expect(page.getByTestId('customer-name')).toHaveValue('Μαρία Παπά');
  await expect(page.getByTestId('customer-phone')).toHaveValue('6900000000');
  await refuseWrite(page, undefined);
  await page.getByTestId('customer-save').click();
  await expect(page.getByTestId('customer')).toHaveCount(before + 1);
  await leave(page, errors);
});

test('customer orders: a refused order, correction and cancel each say so and keep the form; the next tap writes once', async ({ page }) => {
  const errors = await demo(page);
  await page.locator('nav.tabs [data-tab="more"]').click();
  await openCustomers(page);
  await page.getByTestId('customer-add').click();
  await page.getByTestId('customer-name').fill('Μαρία Παπά');
  await page.getByTestId('customer-save').click();
  await page.getByTestId('customer').filter({ hasText: 'Μαρία Παπά' }).click();
  await page.getByTestId('order-crop-parsley').click();
  await page.getByTestId('order-crates').fill('12');
  await refuseWrite(page, { store: 'settings', keyPrefix: 'klouves_orders:' });
  await page.getByTestId('order-save').click();
  await expect(failed(page)).toBeVisible();
  await expect(page.getByTestId('order-crates')).toHaveValue('12');
  await expect(page.getByTestId('customer-order')).toHaveCount(0);
  await refuseWrite(page, undefined);
  await page.getByTestId('order-save').click();
  await expect(page.getByTestId('customer-order')).toHaveCount(1);
  await expect(page.getByTestId('customer-order')).toContainText('12 κλούβες');
  await page.getByTestId('order-edit').click();
  await page.getByTestId('order-edit-crates').fill('7');
  await refuseWrite(page, { store: 'settings', keyPrefix: 'klouves_orders:' });
  await page.getByTestId('order-edit-save').click();
  await expect(failed(page)).toBeVisible();
  await expect(page.getByTestId('order-edit-crates')).toHaveValue('7');
  await expect(page.getByTestId('customer-order')).toContainText('12 κλούβες');
  await refuseWrite(page, undefined);
  await page.getByTestId('order-edit-save').click();
  await expect(page.getByTestId('customer-order')).toContainText('7 κλούβες');
  await page.getByTestId('order-cancel').click();
  await refuseWrite(page, { store: 'settings', keyPrefix: 'klouves_orders:' });
  await page.getByTestId('order-cancel-yes').click();
  await expect(failed(page)).toBeVisible();
  await expect(page.getByTestId('customer-order')).toHaveCount(1);
  await refuseWrite(page, undefined);
  await page.getByTestId('order-cancel-yes').click();
  await expect(page.getByTestId('customer-order')).toHaveCount(0);
  await leave(page, errors);
});

test('stock receipt photo: a refused photo says so and stores nothing; the next pick shows the photo', async ({ page }) => {
  await page.addInitScript(REFUSE_WRITE);
  const errors = await iphone(page);
  await setup(page, false);
  await goTab(page, 'stock');
  await page.getByTestId('stock-open').click();
  await page.getByTestId('receive-open').click();
  const media = (await rowsOf(page, 'media')).length;
  await refuseWrite(page, { store: 'media' });
  await page.locator('input[type=file]').setInputFiles({ name: 'r.png', mimeType: 'image/png', buffer: PIXEL });
  await expect(failed(page)).toBeVisible();
  await expect(page.locator('main .photo')).toHaveCount(0);
  expect((await rowsOf(page, 'media')).length).toBe(media);
  await refuseWrite(page, undefined);
  await page.locator('input[type=file]').setInputFiles({ name: 'r.png', mimeType: 'image/png', buffer: PIXEL });
  await expect(page.locator('main .photo')).toHaveCount(1);
  await expect(failed(page)).toHaveCount(0);
  expect((await rowsOf(page, 'media')).length).toBe(media + 1);
  await leave(page, errors);
});

test('analysis report photo: a refused photo says so and keeps the form; the next pick shows the photo', async ({ page }) => {
  await page.addInitScript(REFUSE_WRITE);
  const errors = await iphone(page);
  await setup(page, false);
  await goTab(page, 'parcels');
  await page.getByTestId('parcel-open').first().click();
  await page.getByTestId('analysis-open').click();
  await page.getByTestId('analysis-add-soil').click();
  await page.locator('input[type=date]').fill('2026-11-10');
  await refuseWrite(page, { store: 'media' });
  await page.locator('input[type=file]').setInputFiles({ name: 'r.png', mimeType: 'image/png', buffer: PIXEL });
  await expect(failed(page)).toBeVisible();
  await expect(page.locator('main .photo')).toHaveCount(0);
  await expect(page.locator('input[type=date]')).toHaveValue('2026-11-10');
  await refuseWrite(page, undefined);
  await page.locator('input[type=file]').setInputFiles({ name: 'r.png', mimeType: 'image/png', buffer: PIXEL });
  await expect(page.locator('main .photo')).toHaveCount(1);
  await expect(failed(page)).toHaveCount(0);
  await leave(page, errors);
});
