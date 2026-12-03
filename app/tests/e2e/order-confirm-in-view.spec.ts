import { expect, test, type Page } from '@playwright/test';
import { iphone } from './helpers/iphone';
import { openCustomers, openSettings } from './helpers/tabs';
import { loadDemoAndSettle } from './helpers/demo';

test.use({ viewport: { width: 375, height: 812 } });

// hata-88: on «Πελάτης Α» (season Demo, ~50 history rows) the «διορθώθηκε» / «ακυρώθηκε» confirmation sat below the whole history, off screen. It now sits on the corrected / cancelled line, which is where the person is looking.
async function openClientA(page: Page): Promise<void> {
  await page.clock.setFixedTime(new Date('2026-11-26T10:00:00Z'));
  await iphone(page);
  await openSettings(page);
  await loadDemoAndSettle(page, 'demo-season-load');
  await expect(page.getByTestId('demo-banner')).toBeVisible();
  await openCustomers(page);
  await page.getByTestId('customer').filter({ hasText: 'Πελάτης Α' }).click();
  await expect.poll(() => page.getByTestId('customer-order').count()).toBeGreaterThan(20);
}
async function inView(page: Page): Promise<{ top: number; bottom: number }> {
  const box = await page.getByTestId('order-change-done').boundingBox();
  expect(box).not.toBeNull();
  return { top: box!.y, bottom: box!.y + box!.height };
}

test('season Demo: after a correction the confirmation is inside the 375×812 screen', async ({ page }) => {
  await openClientA(page);
  await page.getByTestId('order-edit').first().click();
  await page.getByTestId('order-edit-crates').fill('7');
  await page.getByTestId('order-edit-save').click();
  await expect(page.getByTestId('order-change-done')).toContainText('διορθώθηκε');
  const b = await inView(page);
  expect(b.top).toBeGreaterThanOrEqual(0);
  expect(b.bottom).toBeLessThanOrEqual(812);
});

test('season Demo: after a cancel the confirmation is inside the 375×812 screen', async ({ page }) => {
  await openClientA(page);
  await page.getByTestId('order-cancel').first().click();
  await page.getByTestId('order-cancel-yes').click();
  await expect(page.getByTestId('order-change-done')).toContainText('ακυρώθηκε');
  const b = await inView(page);
  expect(b.top).toBeGreaterThanOrEqual(0);
  expect(b.bottom).toBeLessThanOrEqual(812);
});
