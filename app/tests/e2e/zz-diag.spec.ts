import { expect, test } from '@playwright/test';
import { iphone } from './helpers/iphone';
import { fixClock } from './helpers/clock';
import { setup } from './helpers/farm';
// TEMPORARY diagnosis (removed in the next commit): the exact flow of ev-64-3 «axe: the job form», many times, printing what axe flags.
test.use({ viewport: { width: 375, height: 812 } });
for (let i = 0; i < 40; i++) {
  test(`diag repeat ${i}`, async ({ page }) => {
    await fixClock(page); await iphone(page); await setup(page, true);
    await page.locator('nav.tabs [data-tab="today"]').click(); await page.getByTestId('job-open').click();
    const { default: AxeBuilder } = await import('@axe-core/playwright');
    const check = async (at: string) => {
      const before = await page.getByTestId('toast').count();
      const r = await new AxeBuilder({ page }).analyze();
      const after = await page.getByTestId('toast').count();
      for (const v of r.violations.filter((x) => x.impact === 'serious' || x.impact === 'critical')) for (const n of v.nodes)
        console.log('DIAG', i, at, v.id, n.target.join(' '), JSON.stringify(n.any.map((a) => a.data)), 'toast', before, after, 'y', await page.evaluate(() => scrollY), 'html', n.html.slice(0, 160));
    };
    await check('empty');
    await page.getByRole('button', { name: 'Σπανάκι · Κάτω Κάμπος' }).click();
    await page.getByRole('button', { name: 'Kocide 2000' }).click();
    await page.getByRole('button', { name: 'Γιώργος' }).click();
    await page.getByTestId('job-day-other').click();
    await page.getByTestId('job-dose-same').click();
    await expect(page.getByTestId('job-label')).toBeVisible();
    await check('filled');
  });
}
