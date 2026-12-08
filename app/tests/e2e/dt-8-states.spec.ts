import { expect, test, type Page } from '@playwright/test';
import { goTab, openSettings } from './helpers/tabs';
import { iphone } from './helpers/iphone';

// dt-8: empty, loading, offline (design council findings 31, 32, 62, 63, 64, 66, 80, 89), Demo farm, 375 px.
test.use({ viewport: { width: 375, height: 812 } });
async function demo(page: Page): Promise<void> {
  await iphone(page);
  await page.getByTestId('empty-state').locator('button').nth(1).click();
  await expect(page.getByTestId('today-counts')).toBeVisible();
}

test('31: the crop weather grid lists only days that have data (no rows of «—»)', async ({ page }) => {
  await demo(page);
  await goTab(page, 'crops');
  await page.getByTestId('crop-open').first().click();
  await page.getByTestId('detail-planting').first().click();                          // dv-34: the 14-day weather is on the field's weather sheet, one row away
  await page.getByTestId('crop-weather-open').click();
  const days = page.getByTestId('parcel-weather-day');
  await expect(days.first()).toBeVisible();
  const texts = await days.evaluateAll((els) => els.map((e) => e.textContent ?? ''));
  for (const text of texts) expect(text, text).not.toContain('—');
});

test('32: no zero-and-dash noise: a part that says 0 is left out of the task counts, a dry day has no «0 mm»', async ({ page }) => {
  await demo(page);
  const counts = (await page.getByTestId('tasks-counts').innerText()).trim();
  expect(counts).not.toMatch(/(^|·\s*)0\s/);
  for (const rain of await page.getByTestId('wx-rain').allInnerTexts()) expect(rain.trim()).not.toMatch(/^0(,0+)?\s?mm$/);
});

test('63: loading the Demo season: the button says «Φόρτωση…» while it works, and the finished load opens Σήμερα of the Demo farm (ev-48: it used to stay on the settings page with a small line under the buttons)', async ({ page }) => {
  await iphone(page);
  await openSettings(page);
  const season = page.getByTestId('demo-season-load');
  const seen = await season.evaluate(async (b) => { (b as HTMLButtonElement).click(); await new Promise((r) => setTimeout(r, 0)); return `${b.getAttribute('aria-busy')}|${b.textContent ?? ''}`; });
  expect(seen.startsWith('true|Φόρτωση…') || seen.startsWith('false|'), `the button either says «Φόρτωση…» or already finished: ${seen}`).toBe(true);
  await expect(page.locator('nav.tabs [data-tab="today"]')).toHaveAttribute('aria-current', 'page');
  await expect(page.getByTestId('demo-banner')).toBeVisible();
  await expect(page.getByTestId('demo-season-load'), 'the settings page is left').toHaveCount(0);
});

test('64: offline: the chip has its own line in the flow with an icon (hata-57: it never floats over the title)', async ({ page, context }) => {
  await demo(page);
  await context.setOffline(true);
  const chip = page.getByTestId('sync-chip');
  await expect(chip).toBeVisible();
  expect(await chip.evaluate((e) => getComputedStyle(e).position)).toBe('static');
  await expect(chip.locator('svg')).toBeVisible();
  await context.setOffline(false);
});

test('80: «Διαγραφή» of a recurring rule has the same undo toast as every other delete, and Αναίρεση brings it back', async ({ page }) => {
  await demo(page);
  await page.getByTestId('tasks-counts').evaluate((el) => (el as HTMLElement).click());
  const rules = page.getByTestId('recurring').getByTestId('rec-rule');
  await expect(rules).toHaveCount(2);
  await rules.first().getByTestId('rec-remove').click();
  await expect(rules).toHaveCount(1);
  await page.getByTestId('toast').getByRole('button', { name: 'Αναίρεση' }).click();
  await expect(rules).toHaveCount(2);
});

test('89: Άλλα shows the build date, not «0.0.0 · local»; the developer section is still there, closed, in the settings', async ({ page }) => {
  await demo(page);
  await goTab(page, 'more');
  const line = (await page.locator('main p.muted').last().innerText()).trim();
  expect(line).toMatch(/έκδοση \d{1,2}\s[^\s]+\s20\d\d/);
  expect(line).not.toMatch(/local|0\.0\.0/);
  await openSettings(page);
  const dev = page.getByTestId('dev-section');
  await expect(dev).toBeVisible();
  expect(await dev.evaluate((e) => (e as HTMLDetailsElement).open)).toBe(false);
});
