import { expect, test } from '@playwright/test';
import { iphone } from './helpers/iphone';
import { fixClock, installClock } from './helpers/clock';
import { setup } from './helpers/farm';

// ev-64 part 3: the job form reads the three chip days ONCE, when it opens (a form left open past midnight must not tear), and the form has no serious or critical accessibility violation.
test.use({ viewport: { width: 375, height: 812 } });
const openForm = async (page: import('@playwright/test').Page) => {
  await setup(page, true);
  await page.locator('nav.tabs [data-tab="today"]').click();
  await page.getByTestId('job-open').click();
};

test('a form left open past midnight keeps «Σήμερα» pressed and no date picker appears (days are read once)', async ({ page }) => {
  await installClock(page, '2026-11-20T21:59:00Z');   // 23:59 in Athens on the 20th
  await iphone(page);
  await openForm(page);
  await expect(page.getByTestId('job-day-today')).toHaveAttribute('aria-pressed', 'true');
  await page.clock.setSystemTime(new Date('2026-11-20T22:02:00Z'));   // 00:02 on the 21st
  await page.getByRole('button', { name: 'Σπανάκι · Κάτω Κάμπος' }).click();   // any tap re-renders the form
  await expect(page.getByTestId('job-day-today')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByTestId('job-day-other')).toHaveAttribute('aria-pressed', 'false');
  await expect(page.locator('input[type="date"]')).toHaveCount(0);
});

test('axe: the job form has no serious or critical violation (empty form, and filled in)', async ({ page }) => {
  await fixClock(page); await iphone(page);
  await openForm(page);
  const { default: AxeBuilder } = await import('@axe-core/playwright');
  const bad = async () => (await new AxeBuilder({ page }).analyze()).violations.filter((v) => v.impact === 'serious' || v.impact === 'critical').map((v) => v.id);
  expect(await bad()).toEqual([]);
  await page.getByRole('button', { name: 'Σπανάκι · Κάτω Κάμπος' }).click();
  await page.getByRole('button', { name: 'Kocide 2000' }).click();
  await page.getByRole('button', { name: 'Γιώργος' }).click();
  await page.getByTestId('job-day-other').click();
  await page.getByTestId('job-dose-same').click();
  await expect(page.getByTestId('job-label')).toBeVisible();
  expect(await bad()).toEqual([]);
});
