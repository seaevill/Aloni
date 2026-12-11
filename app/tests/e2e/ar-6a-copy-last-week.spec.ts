import { expect, test, type Page } from '@playwright/test';
import { openCustomers } from './helpers/tabs';

test.use({ viewport: { width: 375, height: 812 } });

// ar-6a «Αντιγραφή προηγούμενης εβδομάδας»: drafts («πρόχειρο») are made from last week's orders, are NOT orders, and become ONE order only with «Επιβεβαίωση».
// Fixed clock: Wednesday 2026-12-09 (Athens). Last week = Mon 2026-11-30 to Sun 2026-12-06; a copy lands exactly 7 days later, so 2026-12-03 becomes tomorrow, Thu 2026-12-10.
async function customerWithLastWeekOrder(page: Page): Promise<void> {
  await page.clock.setFixedTime(new Date('2026-12-09T10:00:00Z'));
  await page.goto('/');
  await page.getByTestId('empty-state').locator('button').nth(1).click();
  await expect(page.getByTestId('today-counts')).toBeVisible();
  await openCustomers(page);
  await page.getByTestId('customer-add').click();
  await page.getByTestId('customer-name').fill('Μαρία Παπά');
  await page.getByTestId('customer-save').click();
  await page.getByTestId('customer').filter({ hasText: 'Μαρία Παπά' }).click();
  await page.getByTestId('order-crop-dill').click();
  await page.getByTestId('order-crates').fill('8');
  await page.getByTestId('order-day').fill('2026-12-03');
  await page.getByTestId('order-save').click();
  await expect(page.getByTestId('order-saved')).toBeVisible();
}
const boardHasDill = async (page: Page): Promise<number> => {
  await page.locator('nav.tabs [data-tab="today"]').click();
  await page.getByTestId('loads-line').click();
  await expect(page.getByTestId('sheet-loads').getByTestId('tomorrow-row').first()).toBeVisible();   // the Demo's own rows are there: the board has loaded, so a count of 0 below is real
  const n = await page.getByTestId('sheet-loads').getByTestId('tomorrow-row').filter({ hasText: 'Άνηθος' }).count();
  await page.keyboard.press('Escape');
  return n;
}

test('copy makes drafts that count for nothing; a double tap on «Επιβεβαίωση» makes ONE order; «Αναίρεση» brings the draft back', async ({ page }) => {
  await customerWithLastWeekOrder(page);
  await expect(page.getByTestId('customer-order')).toHaveCount(1);
  await page.getByTestId('draft-copy').click();
  await expect(page.getByTestId('draft')).toHaveCount(1);
  await expect(page.getByTestId('draft')).toContainText('πρόχειρο');
  await expect(page.getByTestId('draft')).toContainText('8 κλούβες');
  await page.getByTestId('draft-copy').click();                                      // a second tap adds nothing
  await expect(page.getByTestId('draft')).toHaveCount(1);
  await expect(page.getByTestId('customer-order')).toHaveCount(1);                    // a draft is not in the order list
  await page.getByTestId('customer-back').click();
  await expect(page.getByTestId('customer').filter({ hasText: 'Μαρία Παπά' })).not.toContainText('Αυτή την εβδομάδα');   // nothing this week yet: the draft is not in the week
  expect(await boardHasDill(page)).toBe(0);                                          // and not in «Αύριο φεύγουν»
  await openCustomers(page);
  await page.getByTestId('customer').filter({ hasText: 'Μαρία Παπά' }).click();
  await page.getByTestId('draft-confirm').dblclick();                                // double tap
  await expect(page.getByTestId('draft')).toHaveCount(0);
  await expect(page.getByTestId('customer-order')).toHaveCount(2);                    // last week's + the new one, never two new ones
  await expect(page.getByTestId('customer-order').filter({ hasText: '8 κλούβες' })).toHaveCount(2);
  await page.getByTestId('toast').getByRole('button').click();                        // «Αναίρεση» (5 s)
  await expect(page.getByTestId('draft')).toHaveCount(1);
  await expect(page.getByTestId('customer-order')).toHaveCount(1);
  await page.getByTestId('draft-confirm').click();
  await expect(page.getByTestId('customer-order')).toHaveCount(2);
  await page.getByTestId('customer-back').click();
  await expect(page.getByTestId('customer').filter({ hasText: 'Μαρία Παπά' })).toContainText('Αυτή την εβδομάδα: 8 κλούβες');
  expect(await boardHasDill(page)).toBe(1);                                          // only now does it leave tomorrow
});

test('a customer with no order last week: the copy says so and makes nothing', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-09T10:00:00Z'));
  await page.goto('/');
  await page.getByTestId('empty-state').locator('button').nth(1).click();
  await openCustomers(page);
  await page.getByTestId('customer-add').click();
  await page.getByTestId('customer-name').fill('Νέος Πελάτης');
  await page.getByTestId('customer-save').click();
  await page.getByTestId('customer').filter({ hasText: 'Νέος Πελάτης' }).click();
  await page.getByTestId('draft-copy').click();
  await expect(page.getByTestId('draft-copy-none')).toBeVisible();
  await expect(page.getByTestId('draft')).toHaveCount(0);
});
