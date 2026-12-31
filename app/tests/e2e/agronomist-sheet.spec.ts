import { expect, test } from '@playwright/test';
import { iphone } from './helpers/iphone';
import { setup } from './helpers/farm';
import { openInfo } from './helpers/info';

test.use({ viewport: { width: 375, height: 812 } });

// tp-13 «Φύλλο για τον γεωπόνο»: opens from Άλλα → Πληροφορίες; every box is empty; a product × crop pair without a signed label gets an empty label row; nothing on it is a number.
test('the agronomist sheet lists empty boxes and an empty label row for an unsigned pair', async ({ page }) => {
  await iphone(page);
  await setup(page, false);                                   // a real farm: Kocide 2000 on Σπανάκι with a complete label that nobody has signed
  await page.locator('nav.tabs [data-tab="more"]').click();
  await openInfo(page);
  await page.getByTestId('agsheet-open').click();
  const sheet = page.getByTestId('agsheet-page');
  await expect(sheet).toBeVisible();
  await expect(page.getByRole('dialog').getByRole('heading', { name: 'Φύλλο για τον γεωπόνο' })).toBeVisible();
  expect(await sheet.getByTestId('ag-row').count()).toBeGreaterThanOrEqual(50);
  await expect(sheet.getByTestId('ag-box').first()).toHaveText('');
  expect(await sheet.locator('input, textarea').count()).toBe(0);            // nothing to type into, nothing pre-filled
  await expect(sheet.getByTestId('ag-row').first()).toContainText('WEATHER');
  const pair = sheet.getByTestId('ag-pair');
  await expect(pair).toHaveCount(1);
  await expect(pair).toContainText('Kocide 2000');
  await expect(pair).toContainText('Σπανάκι');
  await expect(pair.locator('.ag-box')).toHaveCount(6);
  await expect(pair.locator('.ag-box').first()).toHaveText('');
  const rows = await sheet.getByTestId('ag-row').allTextContents();
  expect(rows.filter((r) => /\d/.test(r))).toEqual([]);                      // no box row holds a digit: no placeholder value from RULES.md
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);
  await page.getByTestId('sheet-close').first().click();
  await expect(sheet).toBeHidden();
});
