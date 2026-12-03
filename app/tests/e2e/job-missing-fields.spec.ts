import { expect, test } from '@playwright/test';
import { iphone } from './helpers/iphone';
import { openSettings } from './helpers/tabs';

// hata-55 (O5): the owner plans tomorrow's spray and leaves the dose and unit empty. The message names only those two, not the fields already filled in.
test('season Demo: «Ανάθεση» without a dose and unit names only the dose and the unit', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  const errors = await iphone(page);
  await openSettings(page);
  await page.getByTestId('demo-season-load').click();
  await expect(page.locator('nav.tabs [data-tab="today"]')).toHaveAttribute('aria-current', 'page');      // ev-48: a finished load opens Σήμερα of the Demo farm
  await expect(page.getByTestId('demo-banner')).toBeVisible();
  await page.locator('nav.tabs [data-tab="today"]').click();
  await page.getByTestId('quick-open').click();
  await page.getByTestId('quick-job').click();
  await page.getByRole('button', { name: 'Μαϊντανός · Λάκκα' }).click();
  await page.getByRole('button', { name: 'Υδροξείδιο του χαλκού 35% WG' }).click();
  await page.getByRole('button', { name: 'Νίκος' }).click();
  await page.getByTestId('job-save').click();
  const msg = page.getByTestId('job-error');
  await expect(msg).toHaveText('Συμπληρώστε: δόση, μονάδα δόσης.');
  await expect(msg).not.toContainText('φυτ');
  await expect(msg).not.toContainText('προϊόν');
  await expect(msg).not.toContainText('εργάτη');
  await expect(msg).not.toContainText('ημερομηνία');
  expect(errors).toEqual([]);
});
