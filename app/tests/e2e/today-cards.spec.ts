import { expect, test } from '@playwright/test';
import { iphone } from './helpers/iphone';

// UX1 step 2, reshaped by dv-8/hata-18 and rk-1 (4c-2): Σήμερα says how many plantings need attention (waiting, unknown, re-entry) in ONE count row; the rows themselves, free and held, are one tap away in «Λίστα κοπής».
// Presentation only: the same rows, the same states; nothing is removed and nothing is decided here.
test('the count row opens the list, where every row that needs attention is drawn and keeps its state', async ({ page }) => {
  await iphone(page);
  await page.getByTestId('empty-state').locator('button').nth(1).click();                    // the demo farm
  await expect(page.getByTestId('demo-banner')).toBeVisible();      // hata-115: the Demo load has finished (a farm switch closes an open sheet and rebuilds the screen)
  const row = page.getByTestId('today-held');
  await expect(row).toContainText(/\d/);                                                     // «N σε αναμονή ή άγνωστο»
  const said = Number((await row.innerText()).match(/\d+/)![0]);
  await row.click();
  const list = page.getByTestId('sheet-cut');
  await expect(list.getByTestId('cut').first()).toBeVisible();                              // WebKit draws the rows a moment after the sheet
  expect(await list.locator('[data-testid="cut"][data-state="free"]').count()).toBeGreaterThan(3);
  const attention = list.locator('[data-testid="cut"]:not([data-state="free"])');
  await expect(attention).toHaveCount(said);
  for (let i = 0; i < said; i += 1) await expect(attention.nth(i)).toBeVisible();            // one tap shows every one of them
});
