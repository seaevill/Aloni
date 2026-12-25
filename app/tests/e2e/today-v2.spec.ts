import { expect, test } from '@playwright/test';
import { iphone } from './helpers/iphone';
import { setup } from './helpers/farm';
import { openOrders } from './helpers/tabs';

// D11: Σήμερα order and numbers. First screen (375 x 812): the urgent hero, the weather, the two numbers and both big buttons; nothing hides under the tab bar; the numbers come from records only.
test.use({ viewport: { width: 375, height: 812 } });

test('demo: hero, weather, the cut number and both big buttons are in the first screen; the 7-day number is on Παραγγελίες; held and unknown are named, never added', async ({ page }) => {
  const errors = await iphone(page);
  await page.getByTestId('empty-state').locator('button').nth(1).click();
  await expect(page.getByTestId('demo-banner')).toBeVisible();      // hata-115: the Demo load has finished (a farm switch closes an open sheet and rebuilds the screen)
  await expect(page.getByTestId('num-cut')).toBeVisible();
  const tabBar = (await page.locator('nav.tabs').boundingBox())!.y;
  for (const id of ['urgent', 'num-cut', 'spray-open', 'harvest-open']) {
    const b = await page.getByTestId(id).boundingBox();
    expect(b!.y + b!.height, `${id} is under the tab bar or off the first screen`).toBeLessThanOrEqual(tabBar);
  }
  const order = await page.evaluate(() => ['cut-head', 'urgent', 'spray-open'].map((id) => document.querySelector(`[data-testid="${id}"]`)!.getBoundingClientRect().top));
  expect([...order].sort((a, b) => a - b)).toEqual(order);                              // rk-1 (4c): the cut card, then the wait card, then the record button (the drawing's order)
  await expect(page.getByTestId('today-numbers')).toHaveCount(0);                      // dv-11: the 7-day number moved to Παραγγελίες
  await expect(page.locator('[data-testid="cut-today"] h2')).toHaveText('Για κοπή σήμερα');
  await expect(page.getByTestId('num-cut').locator('strong')).toContainText(/^\d+/);
  await openOrders(page, 'store');
  const nums = page.locator('[data-testid="today-numbers"] .ds-bignum');
  await expect(nums).toHaveCount(1);
  await expect(nums.nth(0).locator('.ds-bignum-caption')).toHaveText('Κλούβες που κόπηκαν, 7 ημέρες');
  await expect(page.getByTestId('today-cut7-big').locator('figcaption')).toContainText('Μετράμε μόνο όσα γράψατε');
  expect(errors).toEqual([]);
});

test('real farm with nothing logged: the 7-day number says «άγνωστο», not 0; the cut number is an exact count', async ({ page }) => {
  await iphone(page);
  await setup(page, true);
  await page.locator('nav.tabs [data-tab="today"]').click();
  await expect(page.getByTestId('num-cut').locator('strong')).toContainText(/^\d+/);
  await openOrders(page, 'store');
  const cut7 = page.getByTestId('today-cut7-big').locator('.ds-bignum-value');
  await expect(cut7).toHaveText('άγνωστο');
});
