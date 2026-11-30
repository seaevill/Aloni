import { expect, test } from '@playwright/test';
import { goTab } from './helpers/tabs';
import { iphone } from './helpers/iphone';

// dv-13: every tab root uses the one app bar (big title on the sage page); the forest band is retired from them.
test('each tab root uses the one app bar (empty farm and Demo)', async ({ page }) => {
  const errors = await iphone(page);
  for (const demo of [false, true]) {
    if (demo) { await page.locator('nav.tabs [data-tab="today"]').click(); }
    if (demo) await page.getByTestId('empty-state').locator('button').nth(1).click();
    for (const id of ['today', 'crops', 'parcels', 'stock', 'more']) {
      await goTab(page, id);
      await expect(page.locator('main .ds-appbar-title'), `${id} ${demo}`).toBeVisible();
      await expect(page.locator('main .band'), `${id} ${demo}: no forest band`).toHaveCount(0);
      if (id === 'crops') await expect(page.locator('main .ds-appbar-title'), `${id} ${demo}`).toHaveText('Φυτά');
    }
  }
  expect(errors).toEqual([]);
});
