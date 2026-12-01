import { expect, test } from '@playwright/test';
import { fixClock } from './helpers/clock';

// Άλλα is grouped by job (work and team · reports and history · information). Every entry that existed is still there and opens (zero feature loss); the Demo block has its own heading.
const SHOTS = '../docs/design/screenshots-2026-11-24';
test('Άλλα: the same entries minus Παραγγελίες and Πελάτες (moved to their tab, dv-11), in the same order, under three group headings, each still opens; the Demo block is labelled', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await fixClock(page);
  await page.goto('/');
  await page.getByTestId('empty-state').locator('button').nth(1).click();
  await expect(page.getByTestId('today-counts')).toBeVisible();
  await page.locator('nav.tabs [data-tab="more"]').click();
  const menu = page.getByTestId('more-menu');
  await expect(menu.locator('h2.menu-group')).toHaveText(['Καθημερινή δουλειά', 'Αναφορές και φωτογραφίες', 'Πληροφορίες']);
  const order = await menu.locator('button.ds-lrow').evaluateAll((els) => els.map((e) => e.getAttribute('data-testid')));
  expect(order).toEqual(['open-register', 'open-stock', 'open-worker-view', 'open-money', 'open-workers', 'open-weekly-report', 'open-photos', 'open-info', 'open-settings']);   // the order the earlier tests fixed: nothing moved, only headings were added and Αποθήκη (is-7) and the settings row (is-9)
  for (const id of ['open-workers', 'open-money', 'open-stock', 'open-worker-view', 'open-register', 'open-weekly-report', 'open-photos', 'open-info', 'open-settings']) await expect(menu.getByTestId(id), id).toBeVisible();
  for (const id of ['open-orders', 'open-customers']) await expect(menu.getByTestId(id), `${id} moved out of Άλλα`).toHaveCount(0);
  await expect(page.getByRole('heading', { name: 'Επίδειξη (φανταστικά στοιχεία)' })).toHaveCount(0);   // the Demo block lives on the settings screen, not under the menu
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);
  await page.waitForTimeout(5000);
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.screenshot({ path: `${SHOTS}/after/5-more-grouped.png` });
  for (const id of ['open-workers', 'open-money', 'open-register', 'open-weekly-report', 'open-photos', 'open-info', 'open-settings']) {
    await menu.getByTestId(id).click();
    await expect(menu, `${id} opens its own view`).toBeHidden();
    await page.getByRole('button', { name: /Πίσω|Επιστροφή/ }).first().click();
    await expect(menu).toBeVisible();
  }
  await menu.getByTestId('open-settings').click();     // the moved block is complete: Demo heading, sign-in card, backup, notifications
  await expect(page.getByRole('heading', { name: 'Επίδειξη (φανταστικά στοιχεία)' })).toBeVisible();
  for (const id of ['sun-toggle', 'demo-load', 'demo-season-load', 'backup-note', 'notifications', 'dev-section', 'this-phone']) await expect(page.getByTestId(id), id).toBeAttached();
  await expect(page.getByTestId('more-menu')).toHaveCount(0);
});
