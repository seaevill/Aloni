import { expect, test, type Page } from '@playwright/test';
import { iphone } from './helpers/iphone';
import { fixClock } from './helpers/clock';
import { setup } from './helpers/farm';
// TEMPORARY diagnosis (removed in the next commit): which element does axe flag in CI's WebKit while the undo toast is open?
test.use({ viewport: { width: 375, height: 812 } });
const BEFORE_PR = '.toast{column-gap:var(--sp-12)!important}.toast .btn{padding:0 var(--sp-8)!important}.toast .btn::before{width:calc(var(--btn-min-w) - var(--sp-16) - 2 * var(--bw-2))!important}';
async function sweep(page: Page, tag: string) {
  const { default: AxeBuilder } = await import('@axe-core/playwright');
  const max = await page.evaluate(() => document.documentElement.scrollHeight - innerHeight);
  const seen = new Set<string>();
  const run = async (at: string) => {
    const r = await new AxeBuilder({ page }).withRules(['color-contrast']).analyze();
    for (const v of r.violations) for (const n of v.nodes) {
      const key = `${n.target.join(' ')} ${JSON.stringify(n.any.map((a) => a.data))}`;
      if (!seen.has(key)) { seen.add(key); console.log('DIAG', tag, at, key, 'toast', JSON.stringify(await page.getByTestId('toast').boundingBox().catch(() => null)), 'html', n.html.slice(0, 120)); }
    }
  };
  console.log('DIAG', tag, 'as-is y', await page.evaluate(() => scrollY), 'max', max, 'toast', JSON.stringify(await page.getByTestId('toast').boundingBox().catch(() => null)));
  await run('as-is');
  for (let y = 0; y <= max; y += 8) { await page.evaluate((v) => window.scrollTo(0, v), y); await run(`y=${y}`); }
  console.log('DIAG', tag, 'distinct', seen.size);
}
test('diag sweep', async ({ page }) => {
  test.setTimeout(900_000);
  await fixClock(page); await iphone(page); await setup(page, true);
  await page.locator('nav.tabs [data-tab="today"]').click(); await page.getByTestId('job-open').click();
  await page.getByRole('button', { name: 'Σπανάκι · Κάτω Κάμπος' }).click();
  await page.getByRole('button', { name: 'Kocide 2000' }).click();
  await page.getByRole('button', { name: 'Γιώργος' }).click();
  await page.getByTestId('job-day-other').click();
  await page.getByTestId('job-dose-same').click();
  await page.getByTestId('toast').getByRole('button').focus();
  await expect(page.getByTestId('job-label')).toBeVisible();
  await sweep(page, 'PR');
  await page.addStyleTag({ content: BEFORE_PR });
  await sweep(page, 'BEFORE_PR');
});
