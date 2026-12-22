import { expect, test, type Page } from '@playwright/test';
import { iphone } from './helpers/iphone';
import { openSettings } from './helpers/tabs';
import { fixClock } from './helpers/clock';
import { loadDemoAndSettle } from './helpers/demo';
import { tapFirstCutRow } from './helpers/cut-list';

// hata-154: the page behind a sheet is locked (body.ds-sheet-open, overflow hidden). Closing the TOP of two nested sheets removed the lock while the sheet below was still open, so the page behind could scroll.
// The lock now goes only when the last sheet is gone (the ✕, the browser's Back and Escape all close the top one).
test.use({ viewport: { width: 375, height: 812 } });

const locked = (page: Page) => page.evaluate(() => ({ cls: document.body.classList.contains('ds-sheet-open'), overflow: getComputedStyle(document.body).overflow }));

async function openNested(page: Page): Promise<void> {
  await fixClock(page);
  await iphone(page);
  await openSettings(page);
  await loadDemoAndSettle(page, 'demo-season-load');
  await expect(page.getByTestId('demo-banner')).toBeVisible();
  await page.locator('nav.tabs [data-tab="today"]').click();
  await tapFirstCutRow(page);
  await page.getByTestId('sheet-crop').locator('button.ds-row').first().click();
  await expect(page.getByTestId('planting')).toBeVisible();
  await page.getByTestId('crop-weather-open').click();
  await expect(page.getByTestId('parcel-weather-source').locator('h2')).toBeFocused();
}

const closers: Record<string, (page: Page) => Promise<void>> = {
  'the ✕': (page) => page.getByTestId('sheet-close').last().click(),
  'the browser Back': async (page) => { await page.goBack(); },
  Escape: (page) => page.keyboard.press('Escape'),
};

for (const [how, close] of Object.entries(closers)) {
  test(`nested sheets: closing the top one with ${how} keeps the page locked; the last close unlocks it`, async ({ page }) => {
    await openNested(page);
    expect(await locked(page)).toEqual({ cls: true, overflow: 'hidden' });
    await close(page);
    await expect(page.getByTestId('parcel-weather-source')).toHaveCount(0);
    await expect(page.getByTestId('planting')).toBeVisible();
    expect(await locked(page), 'the sheet below is still open').toEqual({ cls: true, overflow: 'hidden' });
    await page.getByTestId('sheet-close').last().click();
    await expect(page.getByTestId('planting')).toHaveCount(0);
    await page.getByTestId('sheet-close').click();      // the crop sheet below
    await expect(page.locator('.ds-sheet-layer')).toHaveCount(0);
    expect((await locked(page)).cls).toBe(false);
  });
}
