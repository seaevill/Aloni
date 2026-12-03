import { expect, test } from '@playwright/test';
import { fixClock } from './helpers/clock';

test('the crop detail shows its illustration and lists its recorded plantings', async ({ page, baseURL }) => {
  const origin = new URL(baseURL!).origin;
  await page.setViewportSize({ width: 375, height: 812 });
  await page.route('**/*', (route) => new URL(route.request().url()).origin === origin ? route.continue() : route.abort());
  await fixClock(page);
  await page.goto('/');
  await page.getByTestId('empty-state').locator('button').nth(1).click();
  await expect(page.getByTestId('demo-banner')).toBeVisible();      // hata-115: the Demo load has finished (a farm switch closes an open sheet and rebuilds the screen)
  await page.locator('nav.tabs [data-tab="crops"]').click();
  await page.getByTestId('crop-open').filter({ hasText: 'Σπανάκι' }).click();

  const detail = page.getByTestId('crop-detail');
  await expect(detail.locator('header svg[data-crop="spinach"]')).toBeVisible();
  await expect(detail.locator('[lang="la"]')).toHaveText('Spinacia oleracea');
  // dv-18: the number tile is gone; the recorded plantings are the rows of the one list, 56 px or more each
  await expect(detail.getByTestId('tap-number')).toHaveCount(0);
  const rows = detail.getByTestId('detail-planting');
  await expect(rows).toHaveCount(2);
  await expect(detail.getByTestId('crop-plantings-list')).toContainText('Κάτω Κάμπος');
  await expect(detail.getByTestId('crop-plantings-list')).toContainText('Πάχη Παραλιακό');
  for (const i of [0, 1]) expect((await rows.nth(i).boundingBox())?.height).toBeGreaterThanOrEqual(56);
  await page.setViewportSize({ width: 320, height: 812 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
});
