import { expect, test, type Page } from '@playwright/test';
import { openSettings } from './helpers/tabs';
import { loadDemoAndSettle } from './helpers/demo';

// rk-1 (product recovery): Σήμερα, the owner's home screen, measured on the season Demo with a fixed morning clock (07:30 in Athens, the loads are for TODAY) at four widths. The same numbers go in the PR table, so a later run gives the same figures.
// The first screen is the viewport above the bottom bar. What must be on it, in this order: the weather in one line, the safety lines (re-entry, unknown wait), today's orders, the two record buttons, the first cut rows.
const MORNING = '2026-11-16T05:30:00Z';
const HEIGHT = 812;
type Box = { top: number; bottom: number; height: number };

async function season(page: Page, width: number): Promise<void> {
  await page.setViewportSize({ width, height: HEIGHT });
  await page.clock.setFixedTime(new Date(MORNING));
  await page.goto('/');
  await openSettings(page);
  await loadDemoAndSettle(page, 'demo-season-load');
  await page.locator('nav.tabs [data-tab="today"]').click();
  await expect(page.getByTestId('cut-today')).toBeVisible();
  await expect(page.getByTestId('loads-line')).toBeVisible();   // the orders are read after the rows: the screen is settled when the line is drawn
  let last = -1; let still = 0;   // settled = the page height is the same on four reads in a row (150 ms apart)
  await expect.poll(async () => { const h = await page.evaluate(() => document.documentElement.scrollHeight); still = h === last ? still + 1 : 0; last = h; return still; }, { intervals: [150] }).toBeGreaterThanOrEqual(4);
}
const box = (page: Page, sel: string, nth = 0): Promise<Box | undefined> => page.evaluate(({ sel, nth }) => {
  const el = document.querySelectorAll(sel)[nth]; if (!el) return undefined;
  const r = el.getBoundingClientRect(); return { top: Math.round(r.top + scrollY), bottom: Math.round(r.bottom + scrollY), height: Math.round(r.height) };
}, { sel, nth });

for (const width of [320, 375, 390, 430]) {
  test(`Σήμερα first screen at ${width} px: weather line, safety, orders, buttons and the first cut rows come in that order above the bottom bar`, async ({ page }) => {
    await season(page, width);
    const nav = (await page.evaluate(() => Math.round(document.querySelector('nav.tabs')!.getBoundingClientRect().top)));
    const m = {
      rei: await box(page, '[data-testid=rei-line]'), urgent: await box(page, '[data-testid=urgent]'), loads: await box(page, '[data-testid=loads-line]'), weather: await box(page, '[data-testid=weather-strip]'),
      spray: await box(page, '[data-testid=spray-open]'), harvest: await box(page, '[data-testid=harvest-open]'), cutHead: await box(page, '[data-testid=cut-head]'), cut1: await box(page, '[data-testid=cut]'), cut2: await box(page, '[data-testid=cut]', 1),
      cutGo1: await box(page, '[data-testid=cut-harvest]'), jobs: await box(page, '[data-testid=jobs-head]'), register: await box(page, '[data-testid=today-register]'),
    };
    const height = await page.evaluate(() => document.documentElement.scrollHeight);
    test.info().annotations.push({ type: 'rk-1 measure', description: JSON.stringify({ width, nav, height, ...m }) });
    if (process.env.RK1_PRINT === '1') console.log('RK1', JSON.stringify({ width, nav, height, ...m }));
    if (process.env.RK1_SHOTS) await page.screenshot({ path: `${process.env.RK1_SHOTS}/rk-1-today-${width}-${process.env.RK1_SIDE ?? 'after'}.png` });
    for (const [name, b] of Object.entries({ rei: m.rei, urgent: m.urgent, loads: m.loads, weather: m.weather, spray: m.spray, harvest: m.harvest, cutHead: m.cutHead, cut1: m.cut1 })) {
      expect(b, `${name} is on the page`).toBeDefined();
      if (name === 'cutHead' || name === 'cut1') expect(b!.top, `${name} starts above the bottom bar (${nav} px)`).toBeLessThan(nav);   // 320 px: the header of the cut block is two lines taller, its first row starts below the fold
      else expect(b!.bottom, `${name} ends above the bottom bar (${nav} px)`).toBeLessThanOrEqual(nav);
    }
    // the order: the weather line, the safety lines, the orders, the buttons, then the cut block
    expect(m.weather!.top).toBeLessThan(m.rei!.top);
    expect(m.rei!.top).toBeLessThan(m.loads!.top);
    expect(m.urgent!.top).toBeLessThan(m.loads!.top);
    expect(m.loads!.top).toBeLessThan(m.spray!.top);
    expect(m.spray!.top).toBeLessThan(m.cutHead!.top);
    if (width >= 375) expect(m.cutHead!.top, 'the cut block starts earlier than the 573 px of the audit (320 px stacks the two buttons)').toBeLessThan(573);
    if (width >= 375) expect(m.weather!.height, 'the weather is one line (56 px at most)').toBeLessThanOrEqual(56);
  });
}
