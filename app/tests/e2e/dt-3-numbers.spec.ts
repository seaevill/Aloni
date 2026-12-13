import { expect, test } from '@playwright/test';
import { fixClock } from './helpers/clock';
import { goTab, openOrders } from './helpers/tabs';
import { iphone } from './helpers/iphone';
import { openWho } from './helpers/who';

// dt-3: numbers and dates in one style (design council findings 15, 23-29, 34, 35), seen on the Demo farm at 375 px.
test.use({ viewport: { width: 375, height: 812 } });
const NB = ' ';

// The weather's «today» is the Athens date of the page clock (athensToday in WeatherCard/WeatherSheet and in the Demo import). The claims are checked at fixed clocks before the page loads, so the run does not depend on
// the hour it is made at: noon, and both sides of the Athens midnight in winter (UTC+2) and in summer (UTC+3), where the UTC date and the Athens date differ (hata-87; the same clocks as demo-screens.spec.ts, hata-60).
const CLOCKS: ReadonlyArray<readonly [string, string]> = [
  ['noon', '2026-11-20T10:30:00Z'], ['winter, 1 s before the Athens midnight', '2026-11-20T21:59:59Z'], ['winter, the Athens midnight', '2026-11-20T22:00:00Z'],
  ['summer, 1 s before the Athens midnight', '2026-07-15T20:59:59Z'], ['summer, the Athens midnight', '2026-07-15T21:00:00Z'],
];

for (const [name, instant] of CLOCKS) {
  test(`weather: every temperature says «°C» and has at most one decimal (no 6,909999999999999°) (${name})`, async ({ page }) => {
    await fixClock(page, instant);
    await iphone(page);
    await page.getByTestId('empty-state').locator('button').nth(1).click();
    await expect(page.getByTestId('today-counts')).toBeVisible();
    await expect(page.getByTestId('wx-now-temp')).toContainText(`${NB}°C`);   // the strip fills asynchronously (slower on WebKit): wait for the temperatures, then read the whole strip
    const strip = await page.getByTestId('weather-strip').innerText();
    expect(strip).toContain(`${NB}°C`);
    await page.getByTestId('weather-strip').click();
    await expect(page.getByTestId('weather-hour').first()).toBeVisible();          // allInnerTexts() does not wait: the sheet must be drawn before the hours are read
    const hours = await page.getByTestId('weather-hour').allInnerTexts();
    expect(hours.length).toBeGreaterThan(0);
    for (const h of hours) expect(h, h).toMatch(/^\d\d:00\s*−?\d+(,\d)? °C$/);
    const sheet = await page.locator('.ds-sheet-body').innerText();
    expect(sheet).not.toMatch(/\d,\d{2,}/);                                       // no float tails anywhere in the sheet
    expect(sheet).not.toMatch(/\d°(?!C)/);                                        // no bare «°»
  });
}

test('days: «Δευ 23 Νοε» style with non-breaking spaces; no date at all in a row that happened today', async ({ page }) => {
  await iphone(page);
  await page.getByTestId('empty-state').locator('button').nth(1).click();
  await expect(page.getByTestId('today-counts')).toBeVisible();
  const date = await page.getByTestId('today-date').innerText();
  expect(date).toMatch(new RegExp(`^[^\\s]+${NB}\\d+${NB}[^\\s]+$`));
  if (await page.getByTestId('today-who-more').count()) await openWho(page);   // dl-1: the rows sit behind «Αναλυτικά»
  const done = page.getByTestId('job-done-today');
  if (await done.count()) for (const t of await done.allInnerTexts()) expect(t, 'a row done today shows the time only').not.toMatch(/\d{1,2} [Α-Ωα-ω]{3},/);
  await goTab(page, 'more');
  await openOrders(page, 'klouves');
  const heads = await page.getByTestId('fourweeks-head').evaluateAll((els) => els.map((e) => e.getAttribute('aria-label') ?? ''));
  for (const h of heads) expect(h, 'orders columns use the same day style').toMatch(new RegExp(`^[^\\s/]+${NB}\\d+${NB}[^\\s/]+$`));
});
