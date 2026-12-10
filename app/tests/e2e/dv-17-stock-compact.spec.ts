import { expect, test, type Page } from '@playwright/test';
import { iphone } from './helpers/iphone';
import { openSettings, goTab } from './helpers/tabs';
import { fixClock } from './helpers/clock';
import { loadDemoAndSettle } from './helpers/demo';

// dv-17 (design v2, S8): the Αποθήκη screen is a list of COMPACT product cards (name, registration number, label-state chip, stock balance, the two openers).
// Everything else a card used to carry (group, type, active substance, pack size, expiry, waiting periods, label photo, archive) lives in the product sheet, which keeps its id.
// Page at most 3.500 px at 375 px with the full-season Demo.
const LIMIT = 3500;
const COPPER = /χαλκού/;

async function openSeasonStock(page: Page): Promise<void> {
  test.setTimeout(120_000);
  await page.setViewportSize({ width: 375, height: 812 });
  await fixClock(page);
  await iphone(page);
  await openSettings(page);
  await loadDemoAndSettle(page, 'demo-season-load');
  await goTab(page, 'stock');
  await expect(page.getByTestId('product').first()).toBeVisible();
  await page.waitForTimeout(1200);
}

test('the Αποθήκη page is at most 3.500 px high with the season Demo (375 px)', async ({ page }) => {
  await openSeasonStock(page);
  expect(await page.evaluate(() => document.documentElement.scrollHeight)).toBeLessThanOrEqual(LIMIT);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);
});

const copperCard = (page: Page) => page.locator('[data-testid="product"]:has-text("χαλκού")');

test('the compact card shows name, registration number, label-state chip, balance and the two openers only', async ({ page }) => {
  await openSeasonStock(page);
  const copper = copperCard(page);
  await expect(copper.getByTestId('product-source-open')).toBeVisible();
  await expect(copper.getByTestId('product-noreg')).toBeVisible();
  await expect(copper.getByTestId('product-label-state')).toBeVisible();
  await expect(copper.getByTestId('product-stock')).toHaveText('Υπόλοιπο: 4,5 kg');
  for (const id of ['stock-open', 'labeluse-open']) await expect(copper.getByTestId(id), id).toBeVisible();
  for (const id of ['stock-group', 'stock-active', 'product-expiry', 'product-phi', 'product-archive']) await expect(copper.getByTestId(id), id + ' is in the sheet now').toHaveCount(0);
  const box = await copper.boundingBox();
  expect(box?.height ?? 999).toBeLessThanOrEqual(190);
});

test('label chip for rows without agronomist approval', async ({ page }) => {
  await openSeasonStock(page);
  const copper = copperCard(page);
  await expect(copper.getByTestId('product-label-state')).toContainText('Χωρίς υπογραφή γεωπόνου');
  await expect(copper.getByTestId('product-label-state')).not.toContainText('Με υπογραφή');
});

test('every moved detail opens from the product sheet', async ({ page }) => {
  await openSeasonStock(page);
  await copperCard(page).getByTestId('product-source-open').click();
  const sheet = (id: string) => page.getByTestId('product-source').getByTestId(id);
  await expect(page.getByTestId('product-source')).toBeVisible();
  await expect(sheet('stock-group')).toHaveText('FRAC M01');
  await expect(sheet('stock-active')).toHaveText('copper hydroxide');
  await expect(sheet('product-expiry')).toBeVisible();
  await expect(sheet('product-phi')).toContainText(/\d+ ημέρ(α|ες)/);
  await expect(sheet('product-noreg')).toBeVisible();
  await expect(sheet('product-archive')).toHaveCount(0);   // Demo farm is read-only: no archive there; the real farm has it in the sheet (write-refused-archive.spec)
});
