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

// hata-1: the badge system already draws ONE lock (the ::before mask icon); the line must not add a second drawn lock. Exactly one icon per line, signed and unsigned.
for (const signed of [true, false]) {
  test(`the re-entry line shows exactly ONE lock icon (${signed ? 'signed' : 'unsigned'} label)`, async ({ page }) => {
    await iphone(page);
    await setup(page, signed);
    await spray(page);
    await page.getByTestId('spray-save').click();
    const line = page.getByTestId('rei-line').first();
    await expect(line).toBeVisible();
    if (process.env.SHOT) await line.screenshot({ path: process.env.SHOT });
    await expect(line.locator('svg')).toHaveCount(0);   // no inline icon next to the badge's own
    const mask = await line.locator('.badge').evaluate((el) => { const s = getComputedStyle(el, '::before'); return `${s.content}|${s.getPropertyValue('mask-image') || s.getPropertyValue('-webkit-mask-image')}`; });
    expect(mask).toContain('url(');   // the one drawn lock is still there
  });
}
