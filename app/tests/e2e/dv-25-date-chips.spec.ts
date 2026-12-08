import { expect, test, type Locator, type Page } from '@playwright/test';
import { iphone } from './helpers/iphone';
import { fixClock } from './helpers/clock';
import { setup } from './helpers/farm';

// dv-25: the job form asks «when?» with chips «Σήμερα · Αύριο · Μεθαύριο · Άλλη…». The date picker exists only behind «Άλλη…».
// From Σήμερα a job is assigned in 6 taps and 0 pickers: «+ Ανάθεση», the planting, the product, the worker, «ίδια με ετικέτα» (the signed single value only), save.
test.use({ viewport: { width: 375, height: 812 } });
const picker = (page: Page) => page.locator('input[type="date"]');

test('from Σήμερα: 6 taps, 0 date pickers, the job is planned for today', async ({ page }) => {
  await fixClock(page); await iphone(page);
  await setup(page, true);
  await page.locator('nav.tabs [data-tab="today"]').click();
  let taps = 0; const tap = async (l: Locator) => { await l.click(); taps++; };
  await tap(page.getByTestId('job-open'));
  await expect(page.getByTestId('job-day-today')).toHaveAttribute('aria-pressed', 'true');   // «Σήμερα» is already chosen: no tap
  await expect(picker(page)).toHaveCount(0);
  await tap(page.getByRole('button', { name: 'Σπανάκι · Κάτω Κάμπος' }));
  await tap(page.getByRole('button', { name: 'Kocide 2000' }));
  await tap(page.getByRole('button', { name: 'Γιώργος' }));
  await tap(page.getByTestId('job-dose-same'));
  await expect(page.getByTestId('job-dose')).toHaveValue('0,025');
  await expect(picker(page)).toHaveCount(0);
  await tap(page.getByTestId('job-save'));
  await expect(page.getByTestId('job-saved')).toBeVisible();
  expect(taps).toBe(6);
  await expect(page.getByTestId('job-planned')).toHaveCount(1);   // a job planned for today is a card on Σήμερα (tomorrow and later are only a count row)
});

test('the chips: names, one pressed at a time, the picker only behind «Άλλη…», and a picked day is kept', async ({ page }) => {
  await fixClock(page); await iphone(page);
  await setup(page, true);
  await page.locator('nav.tabs [data-tab="today"]').click();
  await page.getByTestId('job-open').click();
  const chips = page.getByTestId('job-days');
  await expect(chips.getByRole('button')).toHaveText(['Σήμερα', 'Αύριο', 'Μεθαύριο', 'Άλλη…']);
  for (const b of await chips.getByRole('button').all()) expect((await b.boundingBox())!.height, 'a real tap target').toBeGreaterThanOrEqual(48);
  for (const w of [375, 320]) {   // each chip's word is on ONE line (no «Μεθαύρι-ο»), and the row does not scroll sideways
    await page.setViewportSize({ width: w, height: 812 });
    for (const b of await chips.getByRole('button').all()) {
      const lines = await b.evaluate((el) => { const r = document.createRange(); r.selectNodeContents(el); return new Set([...r.getClientRects()].map((x) => Math.round(x.top))).size; });
      expect(lines, `a chip is one line at ${w} px`).toBe(1);
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  }
  await page.setViewportSize({ width: 375, height: 812 });
  await page.getByTestId('job-day-tomorrow').click();
  await expect(page.getByTestId('job-day-tomorrow')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByTestId('job-day-today')).toHaveAttribute('aria-pressed', 'false');
  await expect(picker(page)).toHaveCount(0);
  await page.getByTestId('job-day-after').click();
  await expect(page.getByTestId('job-day-after')).toHaveAttribute('aria-pressed', 'true');
  await page.getByTestId('job-day-other').click();
  await expect(page.getByTestId('job-day-other')).toHaveAttribute('aria-pressed', 'true');
  await expect(picker(page)).toHaveCount(1);
  await expect(picker(page)).toHaveValue('2026-11-22');   // opens on the day that was chosen, nothing is lost
  await picker(page).fill('2026-12-03');
  await page.getByTestId('job-day-today').click();
  await expect(picker(page)).toHaveCount(0);
  await page.getByTestId('job-day-other').click();
  await expect(picker(page)).toHaveValue('2026-11-20');
});

test('a job planned for a far day through «Άλλη…» is saved for that day (not today, not a chip)', async ({ page }) => {
  await fixClock(page); await iphone(page);
  await setup(page, true);
  await page.locator('nav.tabs [data-tab="today"]').click();
  await page.getByTestId('job-open').click();
  await page.getByRole('button', { name: 'Σπανάκι · Κάτω Κάμπος' }).click();
  await page.getByRole('button', { name: 'Kocide 2000' }).click();
  await page.getByRole('button', { name: 'Γιώργος' }).click();
  await page.getByTestId('job-dose-same').click();
  await page.getByTestId('job-day-other').click();
  await picker(page).fill('2026-12-03');
  await page.getByTestId('job-save').click();
  await expect(page.getByTestId('job-saved')).toBeVisible();
  await expect(page.getByTestId('job-planned')).toHaveCount(0);   // later than tomorrow: not a card on Σήμερα
  await expect(page.getByTestId('tasks-counts')).toContainText('Αργότερα 1');
});

test('the dose and the label rules are untouched by the chips: unsigned label = no copy button; a missing dose is still refused', async ({ page }) => {
  await fixClock(page); await iphone(page);
  await setup(page, false);
  await page.locator('nav.tabs [data-tab="today"]').click();
  await page.getByTestId('job-open').click();
  await page.getByRole('button', { name: 'Σπανάκι · Κάτω Κάμπος' }).click();
  await page.getByRole('button', { name: 'Kocide 2000' }).click();
  await page.getByRole('button', { name: 'Γιώργος' }).click();
  await expect(page.getByTestId('job-dose-same')).toHaveCount(0);   // unsigned: no shortcut, whatever day chip is pressed
  await page.getByTestId('job-day-after').click();
  await expect(page.getByTestId('job-dose-same')).toHaveCount(0);
  await page.getByTestId('job-save').click();
  await expect(page.getByTestId('job-error')).toBeVisible();        // the dose is still missing: refused
  await expect(page.getByTestId('job-saved')).toHaveCount(0);
});
