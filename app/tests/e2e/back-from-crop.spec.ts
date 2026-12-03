import { expect, test, type Page } from '@playwright/test';
import { iphone } from './helpers/iphone';
import { goTab, openSettings } from './helpers/tabs';
import { fixClock } from './helpers/clock';
import { loadDemoAndSettle } from './helpers/demo';

// hata-37: a crop page opened from a planting row on a field's page goes BACK to that field's page (not to the Φυτά list); the Φυτά → crop → back path stays as it was.

async function demo(page: Page): Promise<string[]> {
  await fixClock(page);
  const errors = await iphone(page);
  await openSettings(page);
  await loadDemoAndSettle(page, 'demo-season-load');   // the Demo season: fields with plantings
  await expect(page.getByTestId('demo-banner')).toBeVisible();
  return errors;
}

/** Opens the Demo field «Πευκάκια» (it has planting rows) and returns its name. */
async function openParcelWithPlanting(page: Page): Promise<string> {
  await goTab(page, 'parcels');
  await page.getByTestId('parcel-open').filter({ hasText: 'Πευκάκια' }).first().click();
  await expect(page.getByTestId('parcel-detail')).toBeVisible();
  await expect(page.getByTestId('parcel-detail').getByTestId('detail-planting').first()).toBeVisible();
  return (await page.getByTestId('parcel-detail').locator('h1').innerText()).trim();
}

for (const how of ['in-app Πίσω', 'browser history back'] as const) {
  test(`field → planting row → crop page → ${how} returns to the same field page`, async ({ page }) => {
    const errors = await demo(page);
    const name = await openParcelWithPlanting(page);
    await page.getByTestId('parcel-detail').getByTestId('detail-planting').first().click();
    await expect(page.getByTestId('crop-detail')).toBeVisible();
    if (how === 'in-app Πίσω') await page.getByTestId('detail-back').click(); else await page.goBack();
    await expect(page.getByTestId('parcel-detail')).toBeVisible();
    await expect(page.getByTestId('parcel-detail').locator('h1')).toHaveText(name);
    await expect(page.getByTestId('crop-detail')).toHaveCount(0);
    // one more Back leaves the field page for the Χωράφια list, still inside the app
    await page.getByTestId('detail-back').click();
    await expect(page.getByTestId('parcel-open').first()).toBeVisible();
    expect(errors).toEqual([]);
  });
}

for (const how of ['in-app Πίσω', 'browser history back'] as const) {
  test(`Φυτά list → crop page → ${how} still returns to the Φυτά list`, async ({ page }) => {
    const errors = await demo(page);
    await goTab(page, 'crops');
    await page.getByTestId('crop-open').first().click();
    await expect(page.getByTestId('crop-detail')).toBeVisible();
    if (how === 'in-app Πίσω') await page.getByTestId('detail-back').click(); else await page.goBack();
    await expect(page.getByTestId('crop-open').first()).toBeVisible();
    await expect(page.getByTestId('crop-detail')).toHaveCount(0);
    expect(errors).toEqual([]);
  });
}

test('a crop page opened from a field, then the Φυτά tab tapped: a later Φυτά → crop → Πίσω does not jump to the field', async ({ page }) => {
  await demo(page);
  await openParcelWithPlanting(page);
  await page.getByTestId('parcel-detail').getByTestId('detail-planting').first().click();
  await expect(page.getByTestId('crop-detail')).toBeVisible();
  await goTab(page, 'crops');                                    // tapping the active tab: back to the Φυτά list
  await expect(page.getByTestId('crop-open').first()).toBeVisible();
  await page.getByTestId('crop-open').first().click();
  await expect(page.getByTestId('crop-detail')).toBeVisible();
  await page.getByTestId('detail-back').click();
  await expect(page.getByTestId('crop-open').first()).toBeVisible();
  await expect(page.getByTestId('parcel-detail')).toHaveCount(0);
});
