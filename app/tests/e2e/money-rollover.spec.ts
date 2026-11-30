import { expect, test } from '@playwright/test';

test.use({ viewport: { width: 375, height: 812 } });

// hata-28: «Ταμείο» left open over the Athens midnight of 31 Dec → 1 Jan kept showing the year it was opened in.
// A year the person did not pick follows the Athens date; a year they DID pick stays.
const openMoney = async (page: import('@playwright/test').Page) => {
  await page.goto('/');
  await page.getByTestId('empty-state').locator('button').nth(1).click();
  await expect(page.getByTestId('today-counts')).toBeVisible();
  await page.locator('nav.tabs [data-tab="more"]').click();
  await page.getByTestId('open-money').click();
};

test('Ταμείο open at 31 Dec 23:59 (Athens): after midnight the year follows to 2027 on its own', async ({ page }) => {
  await page.clock.install({ time: new Date('2026-12-31T21:59:00Z') });   // 23:59 Athens (UTC+2)
  await openMoney(page);
  await expect(page.getByTestId('money-year-2026')).toHaveAttribute('aria-pressed', 'true');
  await page.clock.fastForward(120_000);                                   // 00:01 on 1 Jan 2027
  await expect(page.getByTestId('money-year-2027')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByTestId('money-year-2026')).toHaveAttribute('aria-pressed', 'false');
});

test('a year the person picked stays picked over the midnight (escape attempt)', async ({ page }) => {
  await page.clock.install({ time: new Date('2026-12-31T21:59:00Z') });
  await openMoney(page);
  await expect(page.getByTestId('money-year-2026')).toHaveAttribute('aria-pressed', 'true');   // the screen is mounted (and its timer set) before the clock moves
  await page.clock.fastForward(120_000);
  await expect(page.getByTestId('money-year-2027')).toHaveAttribute('aria-pressed', 'true');
  await page.getByTestId('money-year-2026').click();
  await page.clock.fastForward(120_000);
  await expect(page.getByTestId('money-year-2026')).toHaveAttribute('aria-pressed', 'true');
});
