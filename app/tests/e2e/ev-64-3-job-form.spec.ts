import { expect, test, type Page } from '@playwright/test';
import { iphone } from './helpers/iphone';
import { fixClock, installClock } from './helpers/clock';
import { setup } from './helpers/farm';

// ev-64 part 3: the job form works the three chip days out once per Athens day (a form left open past midnight neither tears nor saves yesterday), and the form has no serious or critical accessibility violation.
test.use({ viewport: { width: 375, height: 812 } });
const openForm = async (page: Page) => {
  await setup(page, true);
  await page.locator('nav.tabs [data-tab="today"]').click();
  await page.getByTestId('job-open').click();
};

const jobIds = (page: Page) => page.evaluate(() => new Promise<string[]>((ok, bad) => {
  const o = indexedDB.open('aloni'); o.onerror = () => bad(new Error('open'));
  o.onsuccess = () => { const r = o.result.transaction(['jobs']).objectStore('jobs').getAll(); r.onsuccess = () => ok((r.result as Array<{ id: string; planned_for: string }>).map((j) => j.id + '|' + j.planned_for)); };
}));

// A form opened at 23:59 on 20 Nov and used at 00:02 on 21 Nov: the saved day is always the day that is shown / the real Athens day of the chip tapped.
for (const [tap, saved] of [[undefined, '2026-11-20'], ['today', '2026-11-21'], ['tomorrow', '2026-11-22']] as const) {
  test(`past midnight, ${tap ? 'tap «' + tap + '»' : 'no tap'}: saved for ${saved}`, async ({ page }) => {
    await installClock(page, '2026-11-20T21:59:00Z');   // 23:59 in Athens
    await iphone(page);
    await openForm(page);
    await page.clock.setSystemTime(new Date('2026-11-20T22:02:00Z'));   // 00:02 on the 21st
    await page.getByRole('button', { name: 'Σπανάκι · Κάτω Κάμπος' }).click();
    await page.getByRole('button', { name: 'Kocide 2000' }).click();
    await page.getByRole('button', { name: 'Γιώργος' }).click();
    await page.getByTestId('job-dose-same').click();
    if (tap) await page.getByTestId('job-day-' + tap).click();
    else { await expect(page.getByTestId('job-day-other')).toHaveAttribute('aria-pressed', 'true'); await expect(page.locator('input[type="date"]')).toHaveValue(saved); }
    const before = new Set(await jobIds(page));
    await page.getByTestId('job-save').click();
    await expect(page.getByTestId('job-saved')).toBeVisible();
    const added = (await jobIds(page)).filter((x) => !before.has(x));
    expect(added.map((x) => x.split('|')[1])).toEqual([saved]);
  });
}

test('axe: the job form has no serious or critical violation (empty form, and filled in)', async ({ page }) => {
  await fixClock(page); await iphone(page);
  await openForm(page);
  const { default: AxeBuilder } = await import('@axe-core/playwright');
  // one entry per offending element (rule, selector, colours and ratio), so a red run in CI's WebKit names the culprit
  const bad = async () => (await new AxeBuilder({ page }).analyze()).violations.filter((v) => v.impact === 'serious' || v.impact === 'critical')
    .flatMap((v) => v.nodes.map((n) => `${v.id} ${n.target.join(' ')} ${JSON.stringify(n.any.map((a) => a.data))}`));
  expect(await bad()).toEqual([]);
  await page.getByRole('button', { name: 'Σπανάκι · Κάτω Κάμπος' }).click();
  await page.getByRole('button', { name: 'Kocide 2000' }).click();
  await page.getByRole('button', { name: 'Γιώργος' }).click();
  await page.getByTestId('job-day-other').click();
  await page.getByTestId('job-dose-same').click();
  await expect(page.getByTestId('job-label')).toBeVisible();
  expect(await bad()).toEqual([]);
});
