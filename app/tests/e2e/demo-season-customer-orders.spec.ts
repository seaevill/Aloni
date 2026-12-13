import { expect, test } from '@playwright/test';
import { iphone } from './helpers/iphone';
import { openCustomers, openOrders, openSettings } from './helpers/tabs';
import { loadDemoAndSettle } from './helpers/demo';

test.use({ viewport: { width: 375, height: 812 } });

// hata-54: the season Demo keeps its client ids already prefixed (`own:season-A`). The customer page must list the orders the list row counts, and an order typed on the page must join the SAME client (one card in «Αποστολή ανά πελάτη»).
test('season Demo: «Πελάτης Α» page lists his orders; an order added there keeps one dispatch card', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-11-26T10:00:00Z'));
  const errors = await iphone(page);
  await openSettings(page);
  await loadDemoAndSettle(page, 'demo-season-load');
  await expect(page.getByTestId('demo-banner')).toBeVisible();
  await openCustomers(page);
  const row = page.getByTestId('customer').filter({ hasText: 'Πελάτης Α' });
  await expect(row).toContainText('Αυτή την εβδομάδα');
  await row.click();
  await expect(page.getByTestId('customer-orders-none')).toHaveCount(0);
  await expect.poll(() => page.getByTestId('customer-order').count()).toBeGreaterThan(0);
  const before = await page.getByTestId('customer-order').count();
  await page.getByTestId('order-crop-spinach').click();
  await page.getByTestId('order-crates').fill('10');
  await page.getByTestId('order-save').click();
  await expect(page.getByTestId('order-saved')).toBeVisible();
  await expect(page.getByTestId('customer-order')).toHaveCount(before + 1);
  await page.getByTestId('customer-back').click();
  await page.getByTestId('customers-back').click();
  await openOrders(page, 'dispatch');
  await page.getByTestId('dispatch-tomorrow').click();
  await expect(page.getByTestId('dispatch-client').filter({ hasText: 'Πελάτης Α' })).toHaveCount(1);
  await expect(page.getByTestId('dispatch-client').filter({ hasText: 'Πελάτης Α' })).toContainText('= 20½ κλούβες');       // 10½ seeded for tomorrow + the 10 typed, all on the one card (the typed line keeps its own product id, as before)
  expect(errors).toEqual([]);
});
