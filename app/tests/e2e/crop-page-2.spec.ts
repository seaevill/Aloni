import { expect, test } from '@playwright/test';
import { iphone } from './helpers/iphone';
import { goTab, openSettings } from './helpers/tabs';
import { fixClock } from './helpers/clock';
import { loadDemoAndSettle } from './helpers/demo';

// dv-19 (crop page, part 2): «Ιστορικό καλλιέργειας» folds the harvest pace, the year compare and the seed; «Συμβουλές» and «Οδηγός καλλιέργειας» are the last two rows.
test('Σπανάκι: the history section is folded, opens the three cards, and the tips and guide are the last rows', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await fixClock(page);
  await iphone(page);
  await openSettings(page);
  await loadDemoAndSettle(page, 'demo-season-load');
  await expect(page.getByTestId('demo-banner')).toBeVisible();
  await goTab(page, 'crops');
  await page.getByTestId('crop-open').filter({ hasText: 'Σπανάκι' }).first().click();
  const detail = page.getByTestId('crop-detail');
  expect(await page.evaluate(() => document.documentElement.scrollHeight)).toBeLessThanOrEqual(2000);
  const top = (id: string) => detail.getByTestId(id).evaluate((el) => Math.round(el.getBoundingClientRect().top + window.scrollY));
  const history = detail.getByTestId('crop-history');
  await expect(history.locator('summary')).toHaveText('Ιστορικό καλλιέργειας');
  expect(await history.evaluate((el) => (el as HTMLDetailsElement).open)).toBe(false);
  await expect(detail.getByTestId('crop-pace')).toBeHidden();
  // order: last spraying (PHI/REI stay high) -> history -> tips row -> guide row
  const order = [await top('detail-lastspray'), await top('crop-history'), await top('crop-tips-open'), await top('crop-guide-open')];
  expect(order).toEqual([...order].sort((a, b) => a - b));
  for (const id of ['crop-tips-open', 'crop-guide-open']) expect((await detail.getByTestId(id).boundingBox())!.height).toBeGreaterThanOrEqual(56);
  // the three cards open from the section
  await history.locator('summary').click();
  await expect(detail.getByTestId('crop-pace')).toBeVisible();
  await expect(detail.getByTestId('seed-card')).toBeVisible();
  await expect(detail.getByTestId('year-compare')).toBeVisible();
  // the rows still open their sheets
  await detail.getByTestId('crop-tips-open').click();
  await expect(page.getByTestId('crop-tips')).toBeVisible();
  await page.getByTestId('sheet-close').click();
  await detail.getByTestId('crop-guide-open').click();
  await expect(page.getByTestId('crop-guide')).toBeVisible();
});
