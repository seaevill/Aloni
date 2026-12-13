import { expect, test, type Page } from '@playwright/test';
import { iphone } from './helpers/iphone';
import { openSettings } from './helpers/tabs';
import { fixClock } from './helpers/clock';
import { loadDemoAndSettle } from './helpers/demo';

// rk-4b: the spraying form folds a chosen product into one line and steps the tiles of other crops aside. Folding is presentation only: the label box (signature, waiting period, re-entry, maximum, the unsigned / unknown state)
// must stay in plain view while the product list is folded, and the chosen planting must stay visible and pressed while the other crops are out of the way.
test.use({ viewport: { width: 375, height: 812 } });

async function open(page: Page): Promise<void> {
  await fixClock(page, '2026-11-20T10:30:00Z');
  await iphone(page);
  await openSettings(page);
  await loadDemoAndSettle(page, 'demo-season-load');
  await page.getByTestId('spray-open').click();
  await expect(page.getByTestId('spray-plantings')).toBeVisible();
}
const spinach = (page: Page) => page.getByTestId('spray-planting').filter({ hasText: 'Σπανάκι' });

test('while the product list is folded, the signed label box stays visible with its waiting period and re-entry', async ({ page }) => {
  await open(page);
  await spinach(page).first().click();
  await page.getByRole('button', { name: 'Υδροξείδιο του χαλκού 35% WG', exact: true }).click();
  await expect(page.getByTestId('spray-sum-product')).toBeVisible();                 // the list is folded into one line
  await expect(page.locator('.spray-products')).toHaveCount(0);
  const label = page.getByTestId('spray-label');
  await expect(label).toBeVisible();
  await expect(label).toContainText('Υπογραφή γεωπόνου:');
  await expect(label).toContainText('Αναμονή πριν από τη συγκομιδή');
  await expect(label).toContainText('Επανείσοδος');
  await expect(page.getByTestId('spray-dose')).toHaveValue('');                       // folding never fills the dose
});

test('while the product list is folded, a product WITHOUT a signed label shows its unsigned / missing state, never a quiet empty box', async ({ page }) => {
  await open(page);
  await spinach(page).first().click();
  await page.getByRole('button', { name: 'Ουρία 46-0-0', exact: true }).click();
  await expect(page.getByTestId('spray-sum-product')).toBeVisible();
  const label = page.getByTestId('spray-label');
  await expect(label).toBeVisible();
  await expect(label.locator('.badge')).toBeVisible();
  await expect(label.locator('.badge.signed')).toHaveCount(0);                        // nothing says «signed» for it
  await expect(page.getByTestId('spray-dose-same')).toHaveCount(0);                   // and no copy button
  await page.getByTestId('spray-sum-product').click();                                // the line opens the list again, the label box stays
  await expect(page.locator('.spray-products')).toBeVisible();
  await expect(label).toBeVisible();
});

test('while other crops are out of the way, the chosen planting stays visible and pressed; unpicking brings every tile back', async ({ page }) => {
  await open(page);
  const all = await page.getByTestId('spray-planting').count();
  const first = spinach(page).first();
  await first.click();
  await expect(first).toBeVisible();
  await expect(first).toHaveAttribute('aria-pressed', 'true');
  const others = page.getByTestId('spray-planting').filter({ hasNotText: 'Σπανάκι' });
  expect(await others.count()).toBeGreaterThan(0);
  for (const o of await others.all()) { await expect(o).toBeHidden(); await expect(o).toBeDisabled(); }   // out of the way, and still not pickable
  await expect(page.getByTestId('spray-chosen-item')).toHaveCount(1);
  await first.click();
  await expect(page.getByTestId('spray-planting')).toHaveCount(all);
  for (const o of await others.all()) { await expect(o).toBeVisible(); await expect(o).toBeEnabled(); }
});
