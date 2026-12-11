import { expect, test } from '@playwright/test';
import { iphone } from './helpers/iphone';
import { openCustomers, openOrders, openSettings } from './helpers/tabs';
import { loadDemoAndSettle } from './helpers/demo';

test.use({ viewport: { width: 375, height: 812 } });

const count = (page: import('@playwright/test').Page, store: string) => page.evaluate((s) => new Promise<number>((res) => {
  const r = indexedDB.open('aloni'); r.onsuccess = () => { const q = r.result.transaction(s).objectStore(s).count(); q.onsuccess = () => res(q.result); };
}), store);

// hata-165 (safety rule 4): with 0037 confirmed, the season Demo's own orders are NOT moved to the server tables; the board keeps showing them.
test('Demo farm with 0037 confirmed: customers and the dispatch card stay as they were, no rows added to the server tables, outbox 0', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-11-26T10:00:00Z'));
  const errors = await iphone(page);
  await openSettings(page);
  await loadDemoAndSettle(page, 'demo-season-load');
  const seeded = { customers: await count(page, 'customers'), orders: await count(page, 'customer_orders') };   // the season Demo seeds its own rows; the move must add none and take none away
  await page.evaluate(() => new Promise<void>((ok) => { const r = indexedDB.open('aloni'); r.onsuccess = () => { const tx = r.result.transaction('settings', 'readwrite'); tx.objectStore('settings').put({ key: 'readiness', value: { migration: '0037' } }); tx.oncomplete = () => ok(); }; }));
  await page.reload();
  await openCustomers(page);
  await expect(page.getByTestId('customer').filter({ hasText: 'Πελάτης Α' })).toContainText('Αυτή την εβδομάδα');
  await page.getByTestId('customers-back').click();
  await openOrders(page);
  await page.getByTestId('dispatch-tomorrow').click();
  await expect(page.getByTestId('dispatch-client').filter({ hasText: 'Πελάτης Α' })).toHaveCount(1);
  expect(await count(page, 'customers')).toBe(seeded.customers);
  expect(await count(page, 'customer_orders')).toBe(seeded.orders);
  expect(await count(page, 'outbox')).toBe(0);
  expect(errors).toEqual([]);
});
