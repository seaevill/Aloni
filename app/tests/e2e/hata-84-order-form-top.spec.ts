import { expect, test } from '@playwright/test';
import { iphone } from './helpers/iphone';
import { openCustomers, openSettings } from './helpers/tabs';
import { loadDemoAndSettle } from './helpers/demo';

test.use({ viewport: { width: 375, height: 812 } });

// hata-84: on a client who already has a long order history, the «Νέα παραγγελία» entry is the most used thing on the page; it must sit in the first screen, above the history, and every line must still be reachable.
test('season Demo: «Νέα παραγγελία» is inside the first screen of «Πελάτης Α», above the order history', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-11-26T10:00:00Z'));
  const errors = await iphone(page);
  await openSettings(page);
  await loadDemoAndSettle(page, 'demo-season-load');
  await expect(page.getByTestId('demo-banner')).toBeVisible();
  await openCustomers(page);
  await page.getByTestId('customer').filter({ hasText: 'Πελάτης Α' }).click();
  await expect.poll(() => page.getByTestId('customer-order').count()).toBeGreaterThan(0);
  const head = page.getByRole('heading', { name: 'Νέα παραγγελία' });
  const box = await head.boundingBox();
  expect(box?.y ?? 99999).toBeLessThanOrEqual(755);
  const firstLine = await page.getByTestId('customer-order').first().boundingBox();
  expect(box?.y ?? 99999).toBeLessThan(firstLine?.y ?? 0);           // the form comes before the history
  await expect(page.getByTestId('order-crop-spinach')).toBeInViewport();   // the crop choice is on the first screen too
  await expect(page.getByTestId('order-edit').first()).toBeAttached();       // every line and its «Διόρθωση/Ακύρωση» stay reachable below
  expect(errors).toEqual([]);
});
