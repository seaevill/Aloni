import { expect, test, type Page } from '@playwright/test';
import { iphone } from './helpers/iphone';
import { goTab, openSettings } from './helpers/tabs';
import { fixClock } from './helpers/clock';
import { loadDemoAndSettle } from './helpers/demo';

// dv-21 (docs/design/v2/PLAN.md §5, council S12): the Φυτά and Χωράφια lists. A crop row: the crop's picture, its name, ONE status chip, the crates cut in the last 7 days (only when a readable number is logged: never a zero)
// and the names of the fields it grows on. A field row: the chip says «1 από 2 ελεύθερες» when only some plantings are free; the word «Έτοιμο για κοπή» is gone («Χωρίς αναμονή»). A waiting planting is never counted as free.
test.use({ viewport: { width: 375, height: 812 } });

async function season(page: Page, tab: 'crops' | 'parcels'): Promise<void> {
  await fixClock(page);
  await iphone(page);
  await openSettings(page);
  await loadDemoAndSettle(page, 'demo-season-load');
  await expect(page.getByTestId('demo-banner')).toBeVisible();
  await goTab(page, tab);
}
const row = (page: Page, name: string) => page.getByTestId('crop-open').filter({ hasText: name }).first();

test('Φυτά: the 7-day crates and the field names are on the row; the chip says «Χωρίς αναμονή», never «Έτοιμο για κοπή»', async ({ page }) => {
  await season(page, 'crops');
  const spinach = row(page, 'Σπανάκι');
  await expect(spinach.getByTestId('crop-crates7')).toContainText('46');                     // 22 + 24 crates logged in the last 7 days (Demo season)
  await expect(spinach.getByTestId('crop-crates7')).toContainText('7 ημέρες');
  await expect(spinach.getByTestId('crop-fields')).toContainText('Μεγάλος Κάμπος');
  await expect(spinach.getByTestId('crop-fields')).toContainText('Πευκάκια');
  const rocket = row(page, 'Ρόκα');
  await expect(rocket.getByTestId('crop-crates7')).toContainText('12');                      // the readable record only; the unreadable one is not guessed
  await expect(row(page, 'Κόλιανδρο').getByTestId('crop-crates7')).toHaveCount(0);           // nothing logged in 7 days: no number, never 0
  await expect(row(page, 'Κρεμμύδι').getByTestId('crop-fields')).toHaveCount(0);            // no planting: no field names
  await expect(page.locator('main')).not.toContainText('Έτοιμο για κοπή');
  await expect(page.getByTestId('crop-open').filter({ hasText: 'Κόλιανδρο' }).first().locator('.ds-chip')).toHaveText('Χωρίς αναμονή');
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);
  for (const w of [320, 375]) {
    await page.setViewportSize({ width: w, height: 812 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth), `no sideways scroll at ${w}`).toBeLessThanOrEqual(w);
  }
});

test('Φυτά: the first screen still holds six rows, each at least 56 px, and the Demo note sits after the list', async ({ page }) => {
  await season(page, 'crops');
  await page.evaluate(() => window.scrollTo(0, 0));
  const rows = page.getByTestId('crop-open');
  await expect.poll(() => rows.evaluateAll((items) => {
    const navTop = document.querySelector('nav.tabs')?.getBoundingClientRect().top ?? 0;
    return items.filter((item) => { const r = item.getBoundingClientRect(); return r.top >= 0 && r.bottom <= navTop; }).length;
  })).toBeGreaterThanOrEqual(6);
  for (const h of await rows.evaluateAll((items) => items.map((i) => i.getBoundingClientRect().height))) expect(h).toBeGreaterThanOrEqual(56);
  const noteTop = await page.getByTestId('planting-demo-note').evaluate((e) => e.getBoundingClientRect().top + window.scrollY);
  const lastRowTop = await rows.last().evaluate((e) => e.getBoundingClientRect().top + window.scrollY);
  expect(noteTop, 'the Demo note is after the last row').toBeGreaterThan(lastRowTop);
});

test('Χωράφια: Μεγάλος Κάμπος says «1 από 2 ελεύθερες»; a free field says «Χωρίς αναμονή»; a planting with a waiting or unknown period is never counted as free', async ({ page }) => {
  await season(page, 'parcels');
  const chip = (name: string) => page.getByTestId('parcel-open').filter({ hasText: name }).first().getByTestId('parcel-sketch-status');
  await expect(chip('Μεγάλος Κάμπος')).toHaveText('1 από 2 ελεύθερες');
  await expect(chip('Λάκκα')).toHaveText('Χωρίς αναμονή');
  await expect(chip('Κοντά στο Ρέμα')).toHaveText('1 από 2 ελεύθερες');          // Endive waits, Chicory does not
  await expect(chip('Ράχη')).toHaveText('Άγνωστη αναμονή');                       // its only planting has an unknown wait: not free, and not «0 από 1»
  await expect(chip('Πευκάκια')).toHaveText('1 από 3 ελεύθερες');
  await expect(page.locator('main')).not.toContainText('Έτοιμο για κοπή');
  const head = page.getByTestId('kpi-parcels');
  await expect(head).toContainText('7');                                          // the count line opens the same source as before
  await expect(head).toContainText('Χωρίς αναμονή');
  for (const w of [320, 375]) {
    await page.setViewportSize({ width: w, height: 812 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth), `no sideways scroll at ${w}`).toBeLessThanOrEqual(w);
  }
});
