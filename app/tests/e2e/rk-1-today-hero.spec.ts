import { expect, test, type Page } from '@playwright/test';
import { openSettings } from './helpers/tabs';
import { loadDemoAndSettle } from './helpers/demo';

// rk-1 (a): the weather part of Σήμερα is the dark band of the target drawing (docs/design/hedef-2026-12-14/img/simera.png). Measured on the season Demo at a fixed morning, four widths.
// What is checked: the band is dark with light text (contrast), the four tiles sit side by side inside it and inside the page, nothing scrolls sideways, and the safety lines still follow it.
const MORNING = '2026-11-16T05:30:00Z';
const lum = (c: string): number => {
  const [r, g, b] = (c.match(/[\d.]+/g) ?? ['0', '0', '0']).slice(0, 3).map((x) => { const v = Number(x) / 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; });
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
};
const ratio = (a: string, b: string): number => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x! + 0.05) / (y! + 0.05); };

async function season(page: Page, width: number): Promise<void> {
  await page.setViewportSize({ width, height: 812 });
  await page.clock.setFixedTime(new Date(MORNING));
  await page.goto('/');
  await openSettings(page);
  await loadDemoAndSettle(page, 'demo-season-load');
  await page.locator('nav.tabs [data-tab="today"]').click();
  await expect(page.getByTestId('weather-strip')).toBeVisible();
  await expect(page.getByTestId('cut-today')).toBeVisible();
}

for (const width of [320, 375, 390, 430]) {
  test(`Σήμερα weather band at ${width} px: dark, light text 4.5:1 or better, four tiles inside the band (one row), no sideways scroll`, async ({ page }) => {
    await season(page, width);
    const m = await page.evaluate(() => {
      const strip = document.querySelector('[data-testid=weather-strip]') as HTMLElement;
      const sb = strip.getBoundingClientRect();
      const tiles = [...strip.querySelectorAll('.wx-tile')].map((e) => { const r = e.getBoundingClientRect(); return { l: Math.round(r.left), r: Math.round(r.right), t: Math.round(r.top), color: getComputedStyle(e.querySelector('.wx-cap')!).color, bg: getComputedStyle(e).backgroundColor, val: getComputedStyle(e.querySelector('.wx-val')!).color }; });
      const rei = (document.querySelector('[data-testid=rei-line]') as HTMLElement | null)?.getBoundingClientRect();
      return { bg: getComputedStyle(strip).backgroundColor, top: Math.round(sb.top + scrollY), bottom: Math.round(sb.bottom + scrollY), left: Math.round(sb.left), right: Math.round(sb.right), tiles, reiTop: rei ? Math.round(rei.top + scrollY) : undefined, sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth };
    });
    test.info().annotations.push({ type: 'rk-1 hero', description: JSON.stringify({ width, ...m, tiles: m.tiles.length }) });
    if (process.env.RK1_SHOTS) await page.screenshot({ path: `${process.env.RK1_SHOTS}/rk-1-today-hero-${width}-${process.env.RK1_SIDE ?? 'after'}.png` });
    expect(m.tiles).toHaveLength(4);
    expect(lum(m.bg), 'the band is dark').toBeLessThan(0.05);
    for (const t of m.tiles) {
      expect(ratio(t.val, t.bg), 'value text on its tile').toBeGreaterThanOrEqual(4.5);
      expect(ratio(t.color, t.bg), 'caption text on its tile').toBeGreaterThanOrEqual(4.5);
      expect(t.t, 'tiles share one row').toBe(m.tiles[0]!.t);
      expect(t.l).toBeGreaterThanOrEqual(m.left); expect(t.r).toBeLessThanOrEqual(m.right);
    }
    expect(m.sw, 'no sideways scroll').toBeLessThanOrEqual(m.cw);
    if (m.reiTop !== undefined) expect(m.reiTop, 'the re-entry line still follows the weather').toBeGreaterThan(m.bottom - 1);
  });
}
