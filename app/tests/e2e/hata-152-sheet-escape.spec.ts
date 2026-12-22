import { expect, test, type Page } from '@playwright/test';
import { iphone } from './helpers/iphone';
import { openSettings } from './helpers/tabs';
import { fixClock } from './helpers/clock';
import { loadDemoAndSettle } from './helpers/demo';
import { openCutList } from './helpers/cut-list';

// hata-152: two DetailSheets open one inside the other (a planting sheet and the weather sheet its «Καιρός ›» row opens) both listened to Escape on the window, so one key press closed both. Only the topmost sheet answers;
// the second Escape closes the one below. A single open sheet still closes on Escape (two different screens), and with no sheet open Escape does nothing.
test.use({ viewport: { width: 375, height: 812 } });

async function loadSeason(page: Page): Promise<void> {
  await fixClock(page);
  await iphone(page);
  await openSettings(page);
  await loadDemoAndSettle(page, 'demo-season-load');
  await expect(page.getByTestId('demo-banner')).toBeVisible();
  await page.locator('nav.tabs [data-tab="today"]').click();
}

test('planting sheet → «Καιρός ›»: Escape closes only the weather sheet, the second Escape the planting sheet, the focus goes back to the opener', async ({ page }) => {
  await loadSeason(page);
  const cut = (await openCutList(page)).getByTestId('cut').first();
  await cut.focus();
  await page.keyboard.press('Enter');
  const rows = page.getByTestId('sheet-crop').locator('button.ds-row');
  await rows.first().focus();
  await page.keyboard.press('Enter');
  await expect(page.getByTestId('planting')).toBeVisible();
  const opener = page.getByTestId('crop-weather-open');
  await opener.focus();
  await page.keyboard.press('Enter');
  await expect(page.getByTestId('parcel-weather-source')).toBeVisible();
  await expect(page.getByTestId('parcel-weather-source').locator('h2')).toBeFocused();   // the weather sheet's effects have run: its Escape listener is attached
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('parcel-weather-source')).toHaveCount(0);
  await expect(page.getByTestId('planting'), 'the sheet below stays open').toBeVisible();
  await expect(opener).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('planting')).toHaveCount(0);
  await expect(page.getByTestId('sheet-crop')).toBeVisible();      // one Escape per sheet: the crop sheet below it is still there
});

test('one sheet open: Escape closes it (a job sheet and a crop sheet)', async ({ page }) => {
  await loadSeason(page);
  const card = page.getByTestId('jobs-overdue').getByTestId('job-planned').first();
  await card.focus();
  await page.keyboard.press('Enter');
  await expect(page.getByTestId('sheet-job').locator('h2')).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('sheet-job')).toHaveCount(0);
  const cut = (await openCutList(page)).getByTestId('cut').first();
  await cut.focus();
  await page.keyboard.press('Enter');
  await expect(page.getByTestId('sheet-crop').locator('h2')).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('sheet-crop')).toHaveCount(0);
});

test('no sheet open: Escape does nothing', async ({ page }) => {
  await loadSeason(page);
  const url = page.url();
  await page.keyboard.press('Escape');
  await expect(page.locator('nav.tabs [data-tab="today"]')).toBeVisible();
  expect(page.url()).toBe(url);
  await expect(page.locator('.ds-sheet-layer')).toHaveCount(0);
});
