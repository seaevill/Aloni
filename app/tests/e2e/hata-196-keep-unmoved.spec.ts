import { expect, test, type Page } from '@playwright/test';
import { iphone } from './helpers/iphone';
import { openCustomers } from './helpers/tabs';
import { setup } from './helpers/farm';
import { rowsOf } from './helpers/refuse-write';

// hata-196: after the 0037 move a phone customer with a note over 2000 characters vanished from every screen. Fictional data only.
test.use({ viewport: { width: 375, height: 812 }, serviceWorkers: 'block' });

const NOTE = 'α'.repeat(2001);
const put = (page: Page, entries: { key: string; value: unknown }[]): Promise<void> => page.evaluate((list) => new Promise<void>((ok) => { const r = indexedDB.open('aloni'); r.onsuccess = () => { const tx = r.result.transaction('settings', 'readwrite'); for (const e of list) tx.objectStore('settings').put(e); tx.oncomplete = () => ok(); }; }), entries);

test('the unmoved customer is listed with the whole note and the «only on this phone» line; a new order is written on the phone', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-11-16T10:00:00Z'));
  const errors = await iphone(page);
  await setup(page, true);
  const farm = await page.evaluate(() => new Promise<string>((ok) => { const r = indexedDB.open('aloni'); r.onsuccess = () => { const q = r.result.transaction('crops').objectStore('crops').getAll(); q.onsuccess = () => ok((q.result as { farm_id: string }[])[0]!.farm_id); }; }));
  await put(page, [{ key: `customers:${farm}`, value: [{ id: 'cu1', name: 'Πελάτης Δοκιμή', phone: '', note: NOTE }] }, { key: 'readiness', value: { migration: '0037' } },
    { key: `klouves_orders:${farm}`, value: { products: [{ id: 'own-crop:spinach', name: 'Σπανάκι' }], clients: [{ id: 'own:cu1', name: 'Πελάτης Δοκιμή' }], weeks: { '2026-11-16': { 'own-crop:spinach': 4 } }, skipped: 0, days: { '2026-11-18': { 'own:cu1': { 'own-crop:spinach': 4 } } } } },
    { key: `klouves_cropmap:${farm}`, value: { 'own-crop:spinach': 'spinach' } }]);
  await page.reload();
  await page.locator('nav.tabs [data-tab="more"]').click();
  await openCustomers(page);
  const row = page.getByTestId('customer').filter({ hasText: 'Πελάτης Δοκιμή' });
  await expect(row).toBeVisible();
  const line = page.getByText('Αποθηκεύεται μόνο σε αυτό το τηλέφωνο');
  await expect(line).toHaveCount(1);
  await row.click();
  await expect(page.getByTestId('customer-page')).toContainText(NOTE);
  await expect(line).toHaveCount(1);
  await expect(page.getByTestId('customer-order')).toContainText('4 κλούβες');   // typed before the move: still here
  await page.getByTestId('order-crop-spinach').click();
  await page.getByTestId('order-crates').fill('7');
  await page.getByTestId('order-save').click();
  await expect(page.getByTestId('order-saved')).toBeVisible();
  await expect(page.getByTestId('customer-order').filter({ hasText: '7 κλούβες' })).toBeVisible();
  expect(await rowsOf(page, 'customer_orders')).toEqual([]);
  const file = async () => (await rowsOf<{ key: string; value: { days?: Record<string, Record<string, unknown>> } }>(page, 'settings')).find((s) => s.key === `klouves_orders:${farm}`)?.value.days;
  expect(await file()).toEqual({ '2026-11-17': { 'own:cu1': { 'own-crop:spinach': 7 } }, '2026-11-18': { 'own:cu1': { 'own-crop:spinach': 4 } } });
  expect(await rowsOf(page, 'outbox').then((o) => o.filter((r) => JSON.stringify(r).includes('cu1')))).toEqual([]);
  // still there after a reload, on the page too
  await page.reload();
  await page.locator('nav.tabs [data-tab="more"]').click();
  await openCustomers(page);
  await row.click();
  await expect(page.getByTestId('customer-order').filter({ hasText: '7 κλούβες' })).toBeVisible();
  expect(errors).toEqual([]);
});
