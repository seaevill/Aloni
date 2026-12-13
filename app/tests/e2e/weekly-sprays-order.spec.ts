import { expect, test } from '@playwright/test';
import { iphone } from './helpers/iphone';
import { openSettings } from './helpers/tabs';
import { fixClock } from './helpers/clock';
import { athensDateTime } from '../helpers/clock';

// lp-14: the sprays of the weekly report come oldest first and every line names its day (a spray of today used to show only «10:00»).
for (const now of ['2027-01-02T10:30:00Z', '2026-11-20T10:30:00Z', '2026-12-31T21:30:00Z']) test(`season Demo, clock ${now}: weekly report sprays are in time order and each line has a date`, async ({ page }) => {
  await fixClock(page, now);
  await page.setViewportSize({ width: 375, height: 812 });
  const errors = await iphone(page);
  await openSettings(page);
  await page.getByTestId('demo-season-load').click();
  await expect(page.locator('nav.tabs [data-tab="today"]')).toHaveAttribute('aria-current', 'page');
  await expect(page.getByTestId('demo-banner')).toBeVisible();
  await page.locator('nav.tabs [data-tab="more"]').click();
  await page.getByTestId('open-weekly-report').click();
  const report = page.getByTestId('weekly-report');
  await expect(report.getByRole('heading', { name: 'Ψεκασμοί' })).toBeVisible();
  await page.waitForTimeout(600);
  const lines = await report.evaluate((root) => {
    const head = [...root.querySelectorAll('h2')].find((e) => e.textContent === 'Ψεκασμοί');
    return [...(head?.nextElementSibling?.querySelectorAll('li') ?? [])].map((li) => li.textContent ?? '');
  });
  expect(lines.length, 'the season Demo has sprays this week').toBeGreaterThan(1);
  // the month words come from the browser's own Intl (the app prints with the same options), not from a fixed list; the year is the clock's, minus one for a month after the clock's month (the window is 7 days)
  const months = await page.evaluate(() => Array.from({ length: 12 }, (_, m) => new Intl.DateTimeFormat('el-GR', { day: 'numeric', month: 'short', timeZone: 'Europe/Athens' }).formatToParts(new Date(Date.UTC(2026, m, 15, 12))).find((p) => p.type === 'month')!.value));
  const athens = athensDateTime(Date.parse(now));   // the Athens day of the fixed clock (21:30 UTC on 31 Dec is already 1 Jan there)
  const [nowYear, nowMonth] = [Number(athens.slice(0, 4)), Number(athens.slice(5, 7)) - 1];
  const stamp = lines.map((l) => {
    const m = /(\d{1,2}) (\S+), (\d\d):(\d\d)$/.exec(l);
    expect(m, `a date and a time end the line: ${l}`).not.toBeNull();
    const month = months.indexOf(m![2]!);
    expect(month, `the month word of the line is known: ${l}`).toBeGreaterThanOrEqual(0);
    return Date.UTC(month > nowMonth ? nowYear - 1 : nowYear, month, Number(m![1]), Number(m![3]), Number(m![4]));
  });
  expect(stamp, 'oldest first').toEqual([...stamp].sort((a, b) => a - b));
  expect(errors).toEqual([]);
});
