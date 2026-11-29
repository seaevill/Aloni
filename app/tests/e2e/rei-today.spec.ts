import { expect, test } from '@playwright/test';
import { setup, spray } from './helpers/farm';
import { iphone } from './helpers/iphone';

// ev-24: Σήμερα shows a red re-entry line for a field sprayed today, from the same lock as the «Έγινε» gate. Signed label = «έως …»; unsigned = «άγνωστο», never «free».
test('after a spraying with a SIGNED label Σήμερα shows «Επανείσοδος έως …»', async ({ page }) => {
  await iphone(page);
  await setup(page, true);
  await spray(page);
  await page.getByTestId('spray-save').click();
  await expect(page.getByTestId('rei-line').first()).toContainText('Επανείσοδος έως');
  await expect(page.getByTestId('rei-line').first()).toHaveAttribute('data-state', 'running');
});

test('with an UNSIGNED label the line says «Επανείσοδος: άγνωστο» (escape attempt: never «free»)', async ({ page }) => {
  await iphone(page);
  await setup(page, false);
  await spray(page);
  await page.getByTestId('spray-save').click();
  await expect(page.getByTestId('rei-line').first()).toContainText('Επανείσοδος: άγνωστο');
  await expect(page.getByTestId('rei-line').first()).toHaveAttribute('data-state', 'unknown');
});
