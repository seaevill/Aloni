import { expect, test, type Page } from '@playwright/test';
import { iphone } from './helpers/iphone';
import { goTab, openSettings } from './helpers/tabs';
import { fixClock } from './helpers/clock';
import { setup, spray } from './helpers/farm';

// dv-18 (crop page, part 1): a small header, ONE status line, ONE «Φυτεύσεις» list whose row opens the planting sheet (sketch, fertiliser plan, folded 14-day weather, edit, archive, trail),
// the last spraying right under the list. Nothing was lost: every moved item is opened from its new place.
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

const top = async (page: Page, id: string): Promise<number> => page.getByTestId(id).first().evaluate((el) => Math.round(el.getBoundingClientRect().top + window.scrollY));

test('Σπανάκι: small header, one status line, ONE Φυτεύσεις list, the last spraying high on the page', async ({ page }) => {
  await seasonCropPage(page);
  const detail = page.getByTestId('crop-detail');
  // header: the drawing is 44 px beside the name, the Latin name is 14 px italic
  const art = detail.locator('svg[data-crop="spinach"]');
  const artBox = (await art.boundingBox())!;
  expect(artBox.height).toBeLessThanOrEqual(44);
  expect(artBox.height).toBeGreaterThanOrEqual(40);   // drawn at 44 px, never collapsed to nothing
  expect(await detail.locator('[lang="la"]').evaluate((el) => { const s = getComputedStyle(el); return `${s.fontSize} ${s.fontStyle}`; })).toBe('14px italic');
  // the heading «Φυτεύσεις» is there ONCE, and the old «Φυτείες» heading and its number tile are gone
  await expect(detail.getByRole('heading', { name: 'Φυτεύσεις', exact: true })).toHaveCount(1);
  await expect(detail.getByRole('heading', { name: 'Φυτείες' })).toHaveCount(0);
  await expect(detail.getByTestId('tap-number')).toHaveCount(0);
  await expect(page.getByTestId('crop-plantings')).toHaveCount(0);
  await expect(detail.getByTestId('crop-status')).toContainText('Για κοπή:');
  await expect(detail.getByTestId('detail-planting')).toHaveCount(2);
  // the sketch, the fertiliser plan and the weather are NOT on the page: they are in the planting sheet
  await expect(detail.getByTestId('crop-sketch')).toHaveCount(0);
  await expect(detail.getByTestId('fert-plan')).toHaveCount(0);
  // the last spraying (product, date, waiting period from the record) is right under the list
  expect(await top(page, 'detail-lastspray')).toBeLessThanOrEqual(1000);
  await expect(detail.getByTestId('detail-lastspray')).toContainText('Αναμονή');
  const height = await page.evaluate(() => document.documentElement.scrollHeight);
  expect(height).toBeLessThanOrEqual(2300);
});

test('a planting row opens the sheet: sketch, fertiliser plan, the 14-day weather folded (opens with one tap), 56 px rows', async ({ page }) => {
  await seasonCropPage(page);
  const rows = page.getByTestId('detail-planting');
  expect((await rows.first().boundingBox())!.height).toBeGreaterThanOrEqual(56);
  await rows.first().click();
  const sheet = page.getByTestId('planting');
  await expect(sheet.getByRole('dialog')).toBeVisible();
  await expect(sheet.getByTestId('crop-sketch')).toBeVisible();
  await expect(sheet.getByTestId('fert-plan')).toBeVisible();
  const weather = sheet.getByTestId('crop-weather');
  await expect(weather).toBeVisible();
  expect(await weather.evaluate((el) => (el as HTMLDetailsElement).open)).toBe(false);
  await expect(weather.getByTestId('crop-weather-day').first()).toBeHidden();
  await weather.locator('summary').click();
  await expect(weather.getByTestId('crop-weather-day').first()).toBeVisible();
  await sheet.getByTestId('sheet-close').click();
  await expect(sheet).toHaveCount(0);
});

test('real farm: the status line counts only FREE plantings, names the next free day; edit and archive are 2 taps from the list; the trail is in the sheet', async ({ page }) => {
  await iphone(page);
  await setup(page, true);
  await spray(page);
  await page.getByTestId('spray-save').click();
  await goTab(page, 'crops');
  await page.getByTestId('crop-open').first().click();
  const detail = page.getByTestId('crop-detail');
  await expect(detail.getByTestId('crop-status')).toContainText('Για κοπή: 0 από 1');            // a running wait is never counted as free
  await expect(detail.getByTestId('crop-status')).toContainText('επόμενη ελεύθερη');
  await expect(detail.getByTestId('planting-wait').first()).toContainText('Κοπή από');            // the wait line stays on the row
  await expect(detail.getByTestId('planting-edit')).toHaveCount(0);                              // not on the page itself
  await detail.getByTestId('detail-planting').first().click();                                    // tap 1
  await expect(page.getByTestId('planting').getByTestId('planting-edit')).toBeVisible();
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
  await iphone(page);
  await setup(page, false);
  await spray(page);
  await page.getByTestId('spray-save').click();
  await goTab(page, 'crops');
  await page.getByTestId('crop-open').first().click();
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
