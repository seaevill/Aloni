import { expect, test, type Page } from '@playwright/test';
import { iphone } from './helpers/iphone';
import { openSettings, goTab, openWorkerView } from './helpers/tabs';
import { fixClock } from './helpers/clock';
import { loadDemoAndSettle } from './helpers/demo';

// hata-50 (display only): a planting on a field with a visible re-entry line (rei-line) is never labelled «ελεύθερη» / free; the field's own re-entry wording shows instead.
// The per-planting harvest gate is NOT changed (spray.test.ts pins it): chips stay selectable, nothing is blocked.
async function season(page: Page): Promise<void> {
  await page.setViewportSize({ width: 375, height: 812 });
  await fixClock(page);
  await iphone(page);
  await openSettings(page);
  await loadDemoAndSettle(page, 'demo-season-load');
  await expect(page.getByTestId('demo-banner')).toBeVisible();
  await goTab(page, 'today');
  await expect(page.getByTestId('rei-line').first()).toBeVisible();
}
const reiParcels = (page: Page) => page.getByTestId('rei-line').evaluateAll((els) => els.map((e) => (e.textContent ?? '').split(' · ')[0]!.trim()));

test('Σήμερα cut rows: no row on a field with a re-entry line says «ελεύθερη»; the re-entry wording shows instead', async ({ page }) => {
  await season(page);
  const parcels = await reiParcels(page);
  expect(parcels).toContain('Πευκάκια');
  await expect(page.getByTestId('cut-line').filter({ hasText: 'Επανείσοδος' }).first()).toBeAttached();   // the rows load table by table: wait for the re-entry wording before reading
  const rows = await page.getByTestId('cut').evaluateAll((els) => els.map((e) => ({ text: e.textContent ?? '', line: e.querySelector('[data-testid="cut-line"]')?.textContent ?? '' })));
  const mine = rows.filter((r) => parcels.some((p) => r.text.includes(p)));
  expect(mine.length, 'the season Demo has cut rows on the sprayed field').toBeGreaterThan(0);
  for (const r of mine) expect(r.line).not.toContain('ελεύθερη');
  expect(mine.some((r) => r.line.includes('Επανείσοδος')), 'a planting that WAS free now says the re-entry wording').toBe(true);   // the held ones keep their own «αναμονή έως …»
});

test('«Κοπή σήμερα» sheet: a planting on a field with a re-entry line is not under «Χωρίς αναμονή»', async ({ page }) => {
  await season(page);
  const parcels = await reiParcels(page);
  await page.getByTestId('num-cut').click();
  const sheet = page.getByTestId('sheet-cut');
  await expect(sheet).toBeVisible();
  await expect(sheet.locator('h3', { hasText: 'Επανείσοδος στα χωράφια' })).toBeVisible();   // the sheet draws its groups as the tables load
  const groups = await sheet.locator('[data-testid="sheet-group"]').evaluateAll((els) => els.map((el) => ({ head: el.querySelector('h3')?.textContent ?? '', rows: [...el.querySelectorAll('.ds-row')].map((r) => r.textContent ?? '') })));
  const free = groups.filter((g) => g.head === 'Χωρίς αναμονή').flatMap((g) => g.rows);
  for (const r of free) for (const p of parcels) expect(r, 'free group row').not.toContain(p);
  const rei = groups.filter((g) => g.head === 'Επανείσοδος στα χωράφια').flatMap((g) => g.rows);   // a row that WAS free moves under the re-entry heading and says the re-entry wording
  expect(rei.length).toBeGreaterThan(0);
  for (const r of rei) { expect(r).toContain('Επανείσοδος'); expect(parcels.some((p) => r.includes(p))).toBe(true); }
});

// rk-5: a chip below the free ones has no parcel heading over it (it names its field itself: «Κόλιανδρο · Πευκάκια»), so the chip's field is the re-entry parcel named in its own text, else the heading over it.
test('owner harvest form: chips on a re-entry field carry the re-entry wording (no free chip); selecting one shows the line, selection stays possible', async ({ page }) => {
  await season(page);
  const parcels = await reiParcels(page);
  await page.getByTestId('harvest-open').click();
  const chips = page.getByTestId('harvest-chip');
  await expect(chips.filter({ hasText: 'Επανείσοδος' }).first()).toBeVisible();
  const texts = await page.getByTestId('harvest-chip').evaluateAll((els, ps) => els.map((e) => ({ t: (e as HTMLElement).innerText, parcel: ps.find((n) => (e as HTMLElement).innerText.includes(n)) ?? (e.closest('div')?.parentElement?.querySelector('h3')?.textContent ?? '') })), parcels);
  const mine = texts.filter((x) => parcels.includes(x.parcel));
  expect(mine.length).toBeGreaterThan(0);
  for (const x of mine) expect(x.t).toMatch(/Επανείσοδος|έως|άγνωστο/);   // a chip already held by its own waiting period keeps that line
  expect(mine.some((x) => x.t.includes('Επανείσοδος')), 'a chip that WAS free carries the re-entry wording').toBe(true);
  const idx = texts.findIndex((x) => parcels.includes(x.parcel) && x.t.includes('Επανείσοδος'));
  await chips.nth(idx).evaluate((e) => e.scrollIntoView({ block: 'center' }));
  await chips.nth(idx).click();
  await expect(chips.nth(idx)).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByTestId('harvest-rei')).toContainText('Μην μπείτε στο χωράφι');
  await expect(page.getByTestId('harvest-blocked')).toHaveCount(0);   // display only: no new block
});

test('worker harvest tab: same chips, same wording', async ({ page }) => {
  await season(page);
  const parcels = await reiParcels(page);
  await goTab(page, 'more'); await openWorkerView(page); await page.getByRole('button', { name: 'Νίκος' }).click();
  await page.getByTestId('worker-tab-harvest').click();
  const chips = page.getByTestId('harvest-chip');
  await expect(chips.filter({ hasText: 'Επανείσοδος' }).first()).toBeVisible();
  const texts = await chips.evaluateAll((els, ps) => els.map((e) => ({ t: (e as HTMLElement).innerText, parcel: ps.find((n) => (e as HTMLElement).innerText.includes(n)) ?? (e.closest('div')?.parentElement?.querySelector('h3')?.textContent ?? '') })), parcels);
  const mine = texts.filter((x) => parcels.includes(x.parcel));
  expect(mine.length).toBeGreaterThan(0);
  for (const x of mine) expect(x.t).toMatch(/Επανείσοδος|έως|άγνωστο/);   // a chip already held by its own waiting period keeps that line
  expect(mine.some((x) => x.t.includes('Επανείσοδος')), 'a chip that WAS free carries the re-entry wording').toBe(true);
  const idx = texts.findIndex((x) => parcels.includes(x.parcel) && x.t.includes('Επανείσοδος'));
  await chips.nth(idx).evaluate((e) => e.scrollIntoView({ block: 'center' }));
  await chips.nth(idx).click();
  await expect(page.getByTestId('harvest-rei')).toBeVisible();
});
