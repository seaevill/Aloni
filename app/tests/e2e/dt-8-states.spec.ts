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
  await page.getByTestId('detail-planting').first().click();                          // dv-18: the 14-day weather is folded in the planting sheet
  await page.getByTestId('crop-weather').locator('summary').click();
  const days = page.getByTestId('crop-weather-day');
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

test('63: loading the Demo season: the answer sits right under the buttons (it used to appear 300 px lower), the button is idle again after', async ({ page }) => {
  await iphone(page);
  await openSettings(page);
  const season = page.getByTestId('demo-season-load');
  const seen = await season.evaluate(async (b) => { (b as HTMLButtonElement).click(); await new Promise((r) => setTimeout(r, 0)); return `${b.getAttribute('aria-busy')}|${b.textContent ?? ''}`; });
  const msg = page.getByTestId('demo-msg');
  await expect(msg).toBeVisible();
  expect(seen.startsWith('true|Φόρτωση…') || seen.startsWith('false|'), `the button either says «Φόρτωση…» or already finished: ${seen}`).toBe(true);
  const [b, m] = await Promise.all([season.boundingBox(), msg.boundingBox()]);
  expect(m!.y - (b!.y + b!.height), 'the message is right under the buttons').toBeLessThan(80);
  await expect(season).toHaveAttribute('aria-busy', 'false');
  await expect(season).toBeEnabled();
});

test('64: offline: the chip floats over the page with an icon and does not push anything down', async ({ page, context }) => {
  await demo(page);
  const head = page.locator('main .ds-appbar-sub').first();
  const top = await head.evaluate((e) => Math.round(e.getBoundingClientRect().top));
  await context.setOffline(true);
  const chip = page.getByTestId('sync-chip');
  await expect(chip).toBeVisible();
  expect(await chip.evaluate((e) => getComputedStyle(e).position)).toBe('fixed');
  await expect(chip.locator('svg')).toBeVisible();
  expect(await head.evaluate((e) => Math.round(e.getBoundingClientRect().top))).toBe(top);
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
