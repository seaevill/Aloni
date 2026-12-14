import { expect, test, type Page } from '@playwright/test';
import { iphone } from './helpers/iphone';
import { goTab } from './helpers/tabs';
import { fixClock } from './helpers/clock';

// dv-34 (design rule R5: every fact has ONE home): the 14-day weather grid is not on the crop side. The planting sheet of a crop has at most ONE «›» row; the days live on the field's weather sheet.
test.use({ viewport: { width: 375, height: 812 } });

async function demo(page: Page): Promise<void> {
  await fixClock(page, '2026-11-16T10:00:00Z');
  await iphone(page);
  await page.getByTestId('empty-state').locator('button').nth(1).click();
  await expect(page.getByTestId('today-counts')).toBeVisible();
}
const spinachSheet = async (page: Page) => {
  await goTab(page, 'crops');
  await page.getByTestId('crop-open').filter({ hasText: 'Σπανάκι' }).first().click();
  await page.getByTestId('detail-planting').first().click();
  return page.getByTestId('planting');
};

test('the crop page and its planting sheet carry no weather grid: one «›» row at most', async ({ page }) => {
  await demo(page);
  const sheet = await spinachSheet(page);
  await expect(sheet.getByTestId('crop-sketch')).toBeVisible();
  await expect(page.getByTestId('crop-weather-day'), 'no day cells on the crop page or its sheet').toHaveCount(0);
  await expect(page.locator('.crop-weather-grid')).toHaveCount(0);
  await expect(page.getByTestId('crop-weather'), 'no folded grid either').toHaveCount(0);
  const rows = sheet.getByTestId('crop-weather-open');
  await expect(rows).toHaveCount(1);
  // WebKit builds the box from two float32 page coordinates (this row sits at y≈1300-1500 with a fractional part), so an exact 56 px row can read 55.99994. Round to the engine's own layout unit (1/64 px): the row is still held to 56 px, only the float noise is gone.
  expect(Math.round((await rows.boundingBox())!.height * 64) / 64).toBeGreaterThanOrEqual(56);
  await expect(rows.locator('.chev')).toHaveCount(1);
  expect(await page.evaluate(() => document.documentElement.scrollHeight)).toBeLessThanOrEqual(3300);
});

test('nothing lost: that one row opens the field weather sheet with every forecast day, and the field page opens the same sheet', async ({ page }) => {
  await demo(page);
  const sheet = await spinachSheet(page);
  await sheet.getByTestId('crop-weather-open').click();
  const weather = page.getByTestId('parcel-weather-source');
  await expect(weather).toBeVisible();
  const rows = weather.getByTestId('parcel-weather-day');
  await expect(rows).toHaveCount(7);   // the Demo forecast has 7 days (dt-8 31): a day with data is never dropped, a day without is not a row of «—»
  const texts = await rows.evaluateAll((els) => els.map((e) => e.textContent ?? ''));
  for (const text of texts) { expect(text, text).toContain('°'); expect(text, text).not.toContain('—'); }
  const dates = await rows.locator('time').evaluateAll((els) => els.map((e) => e.getAttribute('dateTime') ?? ''));
  expect(dates, 'consecutive from today').toEqual(Array.from({ length: 7 }, (_, i) => `2026-11-${16 + i}`));
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);

  // the field page: a row, a tap, the same days (this is where the weather lives)
  await page.getByTestId('sheet-close').last().click();
  await page.getByTestId('sheet-close').last().click();
  await goTab(page, 'parcels');
  await page.getByTestId('parcel-open').first().click();
  await page.getByTestId('parcel-detail').getByTestId('detail-weather').click();
  const field = page.getByTestId('parcel-weather-source').getByTestId('parcel-weather-day');
  await expect(field).toHaveCount(7);
  await expect(field.first()).toContainText('°');
});
