import { expect, test } from '@playwright/test';
import { loadDemoAndSettle } from './helpers/demo';
import { goTo, iphone } from './helpers/iphone';
import { goTab } from './helpers/tabs';

// hata-169: at 200 % text «Υπόλοιπο: 0,35 kg» was one unbreakable line wider than its card. It may now break, but never between the amount and its unit.
test('200 % text size: the stock balance fits the screen and the amount stays with its unit', async ({ page }) => {
  await iphone(page);
  await page.addStyleTag({ content: 'html { font-size: 200%; }' });
  await goTab(page, 'more'); await page.getByTestId('open-settings').click(); await loadDemoAndSettle(page);
  await goTo(page, 'stock');
  const balances = page.getByTestId('product-stock');
  await expect(balances.first()).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth - 375)).toBeLessThanOrEqual(0);
  const split = await balances.evaluateAll((els) => els.filter((e) => {
    // the last word break before the unit must be a non-breaking space: «0,35 kg» is one piece
    const s = e.textContent ?? '';
    return /\d [^\d\s]+$/.test(s.replace(/\u00a0/g, '_'));
  }).map((e) => e.textContent));
  expect(split).toEqual([]);
});
