import { expect, test, type Page } from '@playwright/test';
import { iphone } from './helpers/iphone';
import { goTab, openSettings } from './helpers/tabs';
import { fixClock } from './helpers/clock';
import { setup, spray } from './helpers/farm';

// dv-18 (crop page, part 1): small header, ONE status line, ONE «Φυτεύσεις» list whose row opens the planting sheet, the last spraying right under the list. Every moved item is opened from its new place.
async function seasonCropPage(page: Page): Promise<void> {
  await page.setViewportSize({ width: 375, height: 812 });
  await fixClock(page);
  await iphone(page);
  await openSettings(page);
  await page.getByTestId('demo-season-load').click();
  await expect(page.getByTestId('demo-banner')).toBeVisible();
  await goTab(page, 'crops');
  await page.getByTestId('crop-open').filter({ hasText: 'Σπανάκι' }).first().click();
  await expect(page.getByTestId('crop-detail')).toBeVisible();
}
const realCropPage = async (page: Page, signed: boolean): Promise<void> => {
  await iphone(page); await setup(page, signed); await spray(page);
  await page.getByTestId('spray-save').click();
  await goTab(page, 'crops');
  await page.getByTestId('crop-open').first().click();
};

test('Σπανάκι: small header, one status line, ONE Φυτεύσεις list, the sheet holds the rest, the last spraying is high on the page', async ({ page }) => {
  await seasonCropPage(page);
  const detail = page.getByTestId('crop-detail');
  const art = (await detail.locator('svg[data-crop="spinach"]').boundingBox())!;
  expect(art.height).toBeLessThanOrEqual(44);
  expect(art.height).toBeGreaterThanOrEqual(40);   // drawn at 44 px, never collapsed
  expect(await detail.locator('[lang="la"]').evaluate((el) => `${getComputedStyle(el).fontSize} ${getComputedStyle(el).fontStyle}`)).toBe('14px italic');
  await expect(detail.getByRole('heading', { name: 'Φυτεύσεις', exact: true })).toHaveCount(1);
  await expect(detail.getByRole('heading', { name: 'Φυτείες' })).toHaveCount(0);
  await expect(detail.getByTestId('tap-number')).toHaveCount(0);
  await expect(page.getByTestId('crop-plantings')).toHaveCount(0);
  await expect(detail.getByTestId('crop-status')).toContainText('Για κοπή:');
  await expect(detail.getByTestId('detail-planting')).toHaveCount(2);
  await expect(detail.getByTestId('crop-sketch')).toHaveCount(0);
  await expect(detail.getByTestId('fert-plan')).toHaveCount(0);
  expect(await detail.getByTestId('detail-lastspray').evaluate((el) => Math.round(el.getBoundingClientRect().top + window.scrollY))).toBeLessThanOrEqual(1000);
  await expect(detail.getByTestId('detail-lastspray')).toContainText('Αναμονή');
  expect(await page.evaluate(() => document.documentElement.scrollHeight)).toBeLessThanOrEqual(2300);
  // a row (56 px or more) opens the sheet: sketch, fertiliser plan, the 14-day weather folded
  const rows = detail.getByTestId('detail-planting');
  expect((await rows.first().boundingBox())!.height).toBeGreaterThanOrEqual(56);
  await rows.first().click();
  const sheet = page.getByTestId('planting');
  await expect(sheet.getByTestId('crop-sketch')).toBeVisible();
  await expect(sheet.getByTestId('fert-plan')).toBeVisible();
  const weather = sheet.getByTestId('crop-weather');
  expect(await weather.evaluate((el) => (el as HTMLDetailsElement).open)).toBe(false);
  await weather.locator('summary').click();
  await expect(weather.getByTestId('crop-weather-day').first()).toBeVisible();
  await sheet.getByTestId('sheet-close').click();
  await expect(sheet).toHaveCount(0);
});

test('real farm: the status counts only FREE plantings and names the next free day; edit and archive are 2 taps from the list', async ({ page }) => {
  await realCropPage(page, true);
  const detail = page.getByTestId('crop-detail');
  await expect(detail.getByTestId('crop-status')).toContainText('Για κοπή: 0 από 1');            // a running wait is never counted as free
  await expect(detail.getByTestId('crop-status')).toContainText('επόμενη ελεύθερη');
  await expect(detail.getByTestId('planting-wait').first()).toContainText('Κοπή από');
  await expect(detail.getByTestId('planting-edit')).toHaveCount(0);
  await detail.getByTestId('detail-planting').first().click();                                    // tap 1
  await page.getByTestId('planting').getByTestId('planting-edit').click();                        // tap 2
  await expect(page.getByTestId('planting-save')).toBeVisible();
  await page.getByRole('button', { name: 'Ακύρωση' }).click();
  await detail.getByTestId('detail-planting').first().click();                                    // tap 1
  await page.getByTestId('planting').getByRole('button', { name: 'Αρχειοθέτηση' }).click();      // tap 2
  await expect(detail.getByTestId('detail-planting')).toHaveCount(0);
  await page.getByTestId('toast').getByRole('button', { name: 'Αναίρεση' }).click();
  await expect(detail.getByTestId('detail-planting')).toHaveCount(1);
});

test('escape attempt: an UNSIGNED label never makes the status line say «ready»; the unknown wait is named', async ({ page }) => {
  await realCropPage(page, false);
  const status = page.getByTestId('crop-detail').getByTestId('crop-status');
  await expect(status).toContainText('Για κοπή: 0 από 1');
  await expect(status).toContainText('Άγνωστη αναμονή');
  await expect(status).not.toContainText('επόμενη ελεύθερη');
  await expect(page.getByTestId('crop-detail').getByTestId('planting-wait').first()).toContainText('άγνωστο');
});

test('the variety and the lot label (traceability) are on the planting row and in its sheet', async ({ page }) => {
  await iphone(page);
  await goTab(page, 'parcels');
  await page.getByTestId('empty-state').locator('button').click();
  await page.locator('main input.input').nth(0).fill('Κάτω Κάμπος'); await page.locator('main input.input').nth(1).fill('0,5');
  await page.getByTestId('parcel-save').click();
  await expect(page.getByTestId('parcel-save')).toBeHidden();
  await goTab(page, 'crops');
  await page.getByTestId('empty-state').locator('button').click();
  await page.getByRole('button', { name: 'Κάτω Κάμπος' }).click(); await page.getByRole('button', { name: 'Σπανάκι' }).click();
  await page.locator('input.input').nth(0).fill('0,25');
  await page.getByLabel('Ποικιλία (προαιρετικό)').fill('Βιρόφλαϊ');
  await page.getByLabel('Παρτίδα (προαιρετικό)').fill('ΠΑΡ-4711');
  await page.getByTestId('planting-save').click();
  await expect(page.getByTestId('planting-save')).toBeHidden();
  await page.getByTestId('crop-open').first().click();
  const row = page.getByTestId('detail-planting').first();
  await expect(row).toContainText('Βιρόφλαϊ');
  await expect(row).toContainText('ΠΑΡ-4711');
  await row.click();
  await expect(page.getByTestId('planting')).toContainText('ΠΑΡ-4711');
});
