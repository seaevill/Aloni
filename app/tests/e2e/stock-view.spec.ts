import { expect, test } from '@playwright/test';
import { openStock } from './helpers/tabs';
import { iphone } from './helpers/iphone';

test('Αποθήκη (prototype layout): app bar, type filters narrow the list, the waiting period shows only from approved labels', async ({ page }) => {
  const errors = await iphone(page);
  await page.getByTestId('empty-state').locator('button').nth(1).click();          // the demo farm
  await expect(page.getByTestId('demo-banner')).toBeVisible();      // hata-115: the Demo load has finished (a farm switch closes an open sheet and rebuilds the screen)
  await openStock(page);
  await expect(page.getByTestId('appbar')).toBeVisible();
  await expect(page.getByTestId('product').first()).toBeVisible();
  const all = await page.getByTestId('product').count();
  expect(all).toBeGreaterThan(2);
  await page.getByTestId('stock-filters').locator('button').nth(1).click();
  const type = (await page.locator('.tag-btn[aria-pressed="true"]').textContent()) ?? '';
  const some = await page.getByTestId('product').count();
  expect(some).toBeGreaterThan(0); expect(some).toBeLessThan(all);
  // dv-17: the type tag and the waiting periods are in the product sheet now: open each card's sheet
  const sheet = page.getByTestId('product-source');
  for (let i = 0; i < some; i++) {
    await page.getByTestId('product').nth(i).getByTestId('product-source-open').click();
    await expect(sheet.getByTestId('product-details').locator('.tag').last()).toHaveText(type);
    for (const phi of await sheet.getByTestId('product-phi').all()) await expect(phi).toContainText(/\d+ ημέρ(α|ες)/);
    await sheet.getByTestId('sheet-close').click();
  }
  await page.getByTestId('stock-filter-all').click();
  await expect(page.getByTestId('product')).toHaveCount(all);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);
  expect(errors).toEqual([]);
});
