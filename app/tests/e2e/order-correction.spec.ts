import { expect, test, type Page } from '@playwright/test';
import { iphone } from './helpers/iphone';
import { setup } from './helpers/farm';
import { openCustomers, openOrders } from './helpers/tabs';

test.use({ viewport: { width: 375, height: 812 } });

// hata-76: a wrongly typed order is corrected (the number REPLACES the old one) or cancelled (it stays in the list as «ακυρώθηκε»); the board, the dispatch and the client page follow. Owner only; nothing is deleted.
const NAME = 'Μαρία Παπά';
async function newCustomerWithOrder(page: Page, crates: string): Promise<void> {
  await openCustomers(page);
  await page.getByTestId('customer-add').click();
  await page.getByTestId('customer-name').fill(NAME);
  await page.getByTestId('customer-save').click();
  await page.getByTestId('customer').filter({ hasText: NAME }).click();
  await page.getByTestId('order-crop-spinach').click();
  await page.getByTestId('order-crates').fill(crates);
  await page.getByTestId('order-save').click();
  await expect(page.getByTestId('order-saved')).toBeVisible();
}
async function dispatchCards(page: Page) {
  await page.getByTestId('customer-back').click();
  await page.getByTestId('customers-back').click();
  await openOrders(page, 'dispatch');
  await page.getByTestId('dispatch-tomorrow').click();
  return page.getByTestId('dispatch-client').filter({ hasText: NAME });
}
async function backToCustomer(page: Page): Promise<void> {
  await openCustomers(page);
  await page.getByTestId('customer').filter({ hasText: NAME }).click();
}
async function runScenario(page: Page): Promise<void> {
  await expect(page.getByTestId('customer-order')).toContainText('100 κλούβες');
  await page.getByTestId('order-edit').click();
  await page.getByTestId('order-edit-crates').fill('-97');
  await page.getByTestId('order-edit-save').click();
  await expect(page.getByTestId('order-edit-error')).toBeVisible();
  await page.getByTestId('order-edit-crates').fill('3');
  await page.getByTestId('order-edit-save').click();
  await expect(page.getByTestId('order-change-done')).toContainText('διορθώθηκε');
  await expect(page.getByTestId('customer-order')).toHaveCount(1);
  await expect(page.getByTestId('customer-order')).toContainText('3 κλούβες');
  await expect(page.getByTestId('customer-order')).not.toContainText('103');
  let cards = await dispatchCards(page);
  await expect(cards).toHaveCount(1);
  await expect(cards).toContainText('= 3 κλούβες');
  await page.locator('nav.tabs [data-tab="today"]').click();
  await page.getByTestId('loads-line').click();
  await expect(page.getByTestId('tomorrow-row').filter({ hasText: 'Σπανάκι' })).toContainText('3');
  await expect(page.getByTestId('tomorrow-row').filter({ hasText: 'Σπανάκι' })).not.toContainText('103');
  await page.getByTestId('sheet-loads').getByTestId('sheet-close').click();
  await backToCustomer(page);
  await page.getByTestId('order-cancel').click();
  await page.getByTestId('order-cancel-no').click();
  await expect(page.getByTestId('customer-order')).toHaveCount(1);          // «Όχι» changes nothing
  await page.getByTestId('order-cancel').click();
  await page.getByTestId('order-cancel-yes').click();
  await expect(page.getByTestId('order-change-done')).toContainText('ακυρώθηκε');
  await expect(page.getByTestId('customer-order')).toHaveCount(0);
  await expect(page.getByTestId('customer-order-cancelled')).toHaveCount(1);   // still in the history, marked cancelled
  await expect(page.getByTestId('customer-order-cancelled')).toContainText('ακυρώθηκε');
  await expect(page.getByTestId('order-edit')).toHaveCount(0);
  cards = await dispatchCards(page);
  await expect(cards).toHaveCount(0);
  await backToCustomer(page);
  await expect(page.getByTestId('customer-order-cancelled')).toHaveCount(1);    // and it is still there after leaving and coming back
  await page.locator('nav.tabs [data-tab="today"]').click();
  // nothing is ordered for tomorrow any more: the board line says so (hata-110 keeps the line on screen and re-reads it in place). The old `toHaveCount(0)` only passed in the instant before the first read finished (q-2u).
  const line = page.getByTestId('loads-line');
  await expect(line).toHaveAttribute('data-state', 'none');
  await expect(line).toContainText('Δεν υπάρχουν παραγγελίες για αύριο.');
  await expect(line).not.toContainText('Σπανάκι');
}

test('phone-only orders: 100 corrected to 3 reads 3 (not 103) on the page, the dispatch and the board; a cancelled line leaves them and stays marked in the history', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-11-16T10:00:00Z'));
  const errors = await iphone(page);
  await setup(page, true);
  await page.locator('nav.tabs [data-tab="more"]').click();
  await newCustomerWithOrder(page, '100');
  await runScenario(page);
  expect(errors).toEqual([]);
});

test('server rows (0037 confirmed): the same correction and cancel are updates of the SAME row (status cancelled, deleted_at stays empty), queued for sync', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-11-16T10:00:00Z'));
  const errors = await iphone(page);
  await setup(page, true);
  await page.evaluate(() => new Promise<void>((ok) => { const r = indexedDB.open('aloni'); r.onsuccess = () => { const tx = r.result.transaction('settings', 'readwrite'); tx.objectStore('settings').put({ key: 'readiness', value: { migration: '0037' } }); tx.oncomplete = () => ok(); }; }));
  await page.reload();
  await page.locator('nav.tabs [data-tab="more"]').click();
  await newCustomerWithOrder(page, '100');
  await runScenario(page);
  const rows = await page.evaluate(() => new Promise<Array<{ status: string; crates_str: string; deleted_at: unknown }>>((res) => { const r = indexedDB.open('aloni'); r.onsuccess = () => { const q = r.result.transaction('customer_orders').objectStore('customer_orders').getAll(); q.onsuccess = () => res(q.result); }; }));
  expect(rows).toHaveLength(1);
  expect(rows[0]).toMatchObject({ status: 'cancelled', crates_str: '3', deleted_at: null });
  expect(errors).toEqual([]);
});
