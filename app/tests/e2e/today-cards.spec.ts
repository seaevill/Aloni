import { expect, test } from '@playwright/test';
import { iphone } from './helpers/iphone';

// UX1 step 2, reshaped by dv-8/hata-18: the plantings that are free to cut come first and are open; the ones that need attention (waiting period running, unknown) sit behind ONE count row and are never hidden for good.
// Presentation only: the same rows, the same states; nothing is removed and nothing is decided here.
test('the free rows are open; the rows that need attention open from one count row, each keeping its state', async ({ page }) => {
  await iphone(page);
  await page.getByTestId('empty-state').locator('button').nth(1).click();                    // the demo farm
  await expect(page.getByTestId('demo-banner')).toBeVisible();      // hata-115: the Demo load has finished (a farm switch closes an open sheet and rebuilds the screen)
  const group = page.getByTestId('cut-held-group');
  await expect(group).toBeVisible();
  await expect(group.locator('summary')).toContainText(/\d/);                                // «N σε αναμονή ή άγνωστο»
  const free = page.locator('[data-testid="cut"][data-state="free"]');
  expect(await free.count()).toBeGreaterThan(3);
  await expect(free.first()).toBeVisible();                                                   // the free ones are open without a tap
  const attention = page.locator('[data-testid="cut"]:not([data-state="free"])');
  const nAttention = await attention.count();
  expect(nAttention).toBeGreaterThan(0);
  await expect(attention.first()).toBeHidden();                                               // closed until the count row is tapped
  await group.locator('summary').click();
  for (let i = 0; i < nAttention; i += 1) await expect(attention.nth(i)).toBeVisible();       // one tap shows every one of them
});
