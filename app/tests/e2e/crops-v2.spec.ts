import { expect, test } from '@playwright/test';
import { fixClock } from './helpers/clock';

test('the detail offers a 14-day parcel weather panel', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 667 });
  await fixClock(page, '2026-11-16T10:00:00Z');
  await page.goto('/');
  await page.getByTestId('empty-state').locator('button').nth(1).click();
  await expect(page.getByTestId('today-counts')).toBeVisible();
  await page.locator('nav.tabs [data-tab="crops"]').click();

  const spinach = page.getByTestId('crop-open').filter({ hasText: 'Σπανάκι' });
  await spinach.click();
  const detail = page.getByTestId('crop-detail');
  await expect(detail.getByTestId('detail-planting')).toHaveCount(2);
  await detail.getByTestId('detail-planting').first().click();                         // dv-34: one «Καιρός ›» row in the planting sheet opens the field's weather sheet
  await page.getByTestId('planting').getByTestId('crop-weather-open').click();
  const weather = page.getByTestId('parcel-weather-source');
  // dt-8 (31): the panel covers 14 days but lists only the days that HAVE a forecast (no rows of «—»); the Demo forecast has 7 days, and none of them may be dropped
  const rows = weather.getByTestId('parcel-weather-day');
  await expect(rows).toHaveCount(7);
  const texts = await rows.evaluateAll((els) => els.map((e) => e.textContent ?? ''));
  for (const text of texts) { expect(text, text).toContain('°'); expect(text, text).not.toContain('—'); }
  const dates = await rows.locator('time').evaluateAll((els) => els.map((e) => e.getAttribute('dateTime') ?? ''));
  expect(dates[0], 'the first listed day is today').toBe('2026-11-16');
  expect(dates, 'the days are consecutive from today: no day with data was skipped').toEqual(Array.from({ length: 7 }, (_, i) => `2026-11-${16 + i}`));
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
});
