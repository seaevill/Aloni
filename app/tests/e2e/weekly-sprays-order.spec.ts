import { expect, test } from '@playwright/test';
import { iphone } from './helpers/iphone';
import { openSettings } from './helpers/tabs';

// lp-14: the sprays of the weekly report come oldest first and every line names its day (a spray of today used to show only «10:00»).
const MONTHS = ['Ιαν', 'Φεβ', 'Μαρ', 'Απρ', 'Μαΐ', 'Ιουν', 'Ιουλ', 'Αυγ', 'Σεπ', 'Οκτ', 'Νοε', 'Δεκ'];
test('season Demo: weekly report sprays are in time order and each line has a date', async ({ page }) => {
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
  const stamp = lines.map((l) => {
    const m = /(\d{1,2}) (\S+), (\d\d):(\d\d)$/.exec(l);
    expect(m, `a date and a time end the line: ${l}`).not.toBeNull();
    return (MONTHS.indexOf(m![2]!.replace('.', '')) * 31 + Number(m![1])) * 10000 + Number(m![3]) * 100 + Number(m![4]);
  });
  expect(stamp, 'oldest first').toEqual([...stamp].sort((a, b) => a - b));
  expect(errors).toEqual([]);
});
