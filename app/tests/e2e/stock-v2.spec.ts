import { expect, test } from '@playwright/test';
import { openStock } from './helpers/tabs';

test('Demo stock cards show the recorded group and substance at 320 px', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 667 });
  await page.goto('/');
  await page.getByTestId('empty-state').locator('button').nth(1).click();
  await expect(page.getByTestId('today-counts')).toBeVisible();
  await openStock(page);

  const copper = page.getByTestId('product').filter({ hasText: 'χαλκού' });
  await expect(copper.getByTestId('product-noreg')).toBeVisible();
  await copper.getByTestId('product-source-open').click();   // dv-17: group and substance are in the product sheet now
  const sheet = page.getByTestId('product-source');
  await expect(sheet.getByTestId('stock-group')).toHaveText('FRAC M01');
  await expect(sheet.getByTestId('stock-active')).toHaveText('copper hydroxide');
  await sheet.getByTestId('sheet-close').click();
  const filter = page.getByTestId('stock-filter-all');
  expect((await filter.boundingBox())?.height).toBeGreaterThanOrEqual(56);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
});
