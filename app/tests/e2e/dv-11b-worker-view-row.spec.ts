import { expect, test } from '@playwright/test';
import { loadDemoAndSettle } from './helpers/demo';
import { goTab } from './helpers/tabs';

// dv-11b (PLAN.md §4): the Demo-only «Προβολή εργάτη» row is not on the Άλλα menu any more; it sits in «Ρυθμίσεις και σύνδεση». It stays a Demo-only row: the real farm never shows it, on either screen.
const ROW = 'open-worker-view';

test('Demo: «Προβολή εργάτη» is not on Άλλα, it is in Ρυθμίσεις και σύνδεση, and opens the worker screen from there', async ({ page }) => {
  await page.goto('/');
  await goTab(page, 'more'); await page.getByTestId('open-settings').click();
  await loadDemoAndSettle(page);
  await goTab(page, 'more');
  await expect(page.getByTestId('more-menu')).toBeVisible();
  await expect(page.getByTestId('more-menu').getByTestId(ROW), 'not on the Άλλα menu').toHaveCount(0);
  await page.getByTestId('open-settings').click();
  await expect(page.getByRole('heading', { name: 'Ρυθμίσεις και σύνδεση' })).toBeVisible();
  const row = page.getByTestId(ROW);
  await expect(row, 'in Ρυθμίσεις και σύνδεση').toHaveCount(1);
  await expect(row).toContainText('Προβολή εργάτη');
  await row.click();
  await expect(page.getByTestId('worker-app')).toBeVisible();
  await expect(page.locator('nav.tabs')).toHaveCount(0);
});

test('real farm: the row is nowhere, neither on Άλλα nor in Ρυθμίσεις και σύνδεση, also after the Demo was loaded and the farm switched back', async ({ page }) => {
  await page.goto('/');
  await goTab(page, 'more');
  await expect(page.getByTestId('more-menu')).toBeVisible();
  await expect(page.getByTestId(ROW), 'Άλλα, real farm').toHaveCount(0);
  await page.getByTestId('open-settings').click();
  await expect(page.getByRole('heading', { name: 'Ρυθμίσεις και σύνδεση' })).toBeVisible();
  await expect(page.getByTestId(ROW), 'settings, real farm').toHaveCount(0);
  await loadDemoAndSettle(page);
  await goTab(page, 'more'); await page.getByTestId('open-settings').click();
  await expect(page.getByTestId(ROW), 'settings, Demo farm').toHaveCount(1);
  const picker = page.locator('.seg.two').nth(1).locator('button');   // «Ενεργό χωράφι»: the real farm first, the Demo second
  await expect(picker).toHaveCount(2);
  await picker.first().click();
  await expect(picker.first()).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByTestId(ROW), 'settings, real farm after the switch').toHaveCount(0);
  await goTab(page, 'more');
  await expect(page.getByTestId('more-menu')).toBeVisible();
  await expect(page.getByTestId(ROW), 'Άλλα, real farm after the switch').toHaveCount(0);
});
