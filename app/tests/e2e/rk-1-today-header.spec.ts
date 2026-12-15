import { expect, test, type Page } from '@playwright/test';
import { openSettings } from './helpers/tabs';
import { loadDemoAndSettle } from './helpers/demo';

// rk-1 (b): the header of Σήμερα is ONE dark block with the weather band (docs/design/hedef-2026-12-14/img/simera.png): the date line and the Demo mark sit on the dark, and no light header block is left above the tiles.
// Measured on the season Demo at a fixed morning, four widths. No new wording: the title, the Demo sentence and the date line are the ones the screen already had.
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
  await expect(page.getByTestId('today-date')).toBeVisible();
}

for (const width of [320, 375, 390, 430]) {
  test(`Σήμερα header at ${width} px: date line and Demo mark on the dark band, no light header block above the tiles`, async ({ page }) => {
    await season(page, width);
    const m = await page.evaluate(() => {
      const rect = (id: string) => { const e = document.querySelector(`[data-testid="${id}"]`) as HTMLElement; const r = e.getBoundingClientRect(); return { top: r.top + scrollY, bottom: r.bottom + scrollY, left: r.left, right: r.right, color: getComputedStyle(e).color, text: e.textContent ?? '' }; };
      const bgAt = (x: number, y: number): string => {   // the first painted background under a point, from the front
        for (const e of document.elementsFromPoint(x, y)) { const b = getComputedStyle(e).backgroundColor; if (b !== 'rgba(0, 0, 0, 0)' && b !== 'transparent') return b; }
        return 'rgb(255, 255, 255)';
      };
      const strip = rect('weather-strip'); const date = rect('today-date'); const demo = rect('demo-banner');
      const tile = document.querySelector('[data-testid=weather-strip] .wx-tile') as HTMLElement;
      const dark: string[] = [];
      for (let y = 0; y < Math.round(strip.top) + 40; y += 6) dark.push(bgAt(2, y));   // the left edge, from the top of the page to inside the tiles
      const cx = Math.round(innerWidth / 2); const mid: string[] = [];
      for (let y = 0; y < Math.round(strip.top) + 40; y += 6) if (y < demo.top - 1 || y > demo.bottom + 1) mid.push(bgAt(cx, y));   // the Demo pill itself is amber on purpose
      const dateBg = bgAt(Math.round((date.left + date.right) / 2), Math.round(date.top + (date.bottom - date.top) / 2));
      const demoBg = bgAt(Math.round(demo.left + 4), Math.round(demo.top + (demo.bottom - demo.top) / 2));
      const bell = document.querySelector('[data-testid=appbar-actions] button') as HTMLElement | null;
      return { strip, date, demo, dark, mid, dateBg, demoBg, tileBg: getComputedStyle(tile).backgroundColor, actions: document.querySelectorAll('[data-testid=appbar-actions] button').length, bellH: bell ? Math.round(bell.getBoundingClientRect().height) : 0, sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth };
    });
    test.info().annotations.push({ type: 'rk-1 header', description: JSON.stringify({ width, tilesTop: Math.round(m.strip.top), dateTop: Math.round(m.date.top), demoTop: Math.round(m.demo.top) }) });
    for (const c of [...m.dark, ...m.mid]) expect(lum(c), 'every point from the top of the page down to the tiles is on the dark band').toBeLessThan(0.1);   // the band is #14201a (0.014) and the tiles #174b37 (0.06); the light page ground is 0.9
    expect(m.demo.text, 'the existing Demo sentence is kept').toContain('Επίδειξη');
    expect(ratio(m.demo.color, m.demoBg), 'Demo mark text on its own ground').toBeGreaterThanOrEqual(4.5);
    expect(ratio(m.date.color, m.dateBg), 'date line on the dark band').toBeGreaterThanOrEqual(4.5);
    expect(m.date.top, 'the date line is above the tiles').toBeLessThan(m.strip.top);
    expect(m.demo.top, 'the Demo mark is above the tiles').toBeLessThan(m.strip.top);
    expect(m.actions, 'the bell and the share button stay').toBe(2);
    expect(m.bellH, 'a tap target').toBeGreaterThanOrEqual(44);
    expect(m.sw, 'no sideways scroll').toBeLessThanOrEqual(m.cw);
  });
}

test('Σήμερα header: after the page scrolls the bar is the light sticky bar again (title and buttons readable), the Demo chip is in it', async ({ page }) => {
  await season(page, 375);
  await page.evaluate(() => window.scrollTo(0, 900));
  await expect(page.getByTestId('demo-chip')).toBeVisible();
  const read = () => page.evaluate(() => { const b = document.querySelector('[data-testid=appbar]') as HTMLElement; return { bg: getComputedStyle(b).backgroundColor, t: getComputedStyle(b.querySelector('.ds-appbar-title')!).color }; });
  await expect.poll(async () => lum((await read()).bg), { message: 'the scrolled bar is not the dark hero (it fades back over 200 ms)' }).toBeGreaterThan(0.3);
  const m = await read();
  expect(ratio(m.t, m.bg), 'title readable on the light bar').toBeGreaterThanOrEqual(4.5);
});

// The real farm (no Demo ribbon, so the strip wrapper is empty): the header must not reserve the ribbon's height. Main's spacing: bar, an 8 px gap, the date line. An empty dark band here would push every row down on Bora's real phone.
for (const width of [320, 375, 430]) {
  test(`Σήμερα header on the real farm at ${width} px: no empty strip, the date line sits 8 px under the bar, the gap is dark`, async ({ page }) => {
    await page.setViewportSize({ width, height: 812 });
    await page.clock.setFixedTime(new Date(MORNING));
    await page.goto('/');
    await expect(page.getByTestId('today-date')).toBeVisible();
    await expect(page.getByTestId('demo-banner')).toHaveCount(0);
    const m = await page.evaluate(() => {
      const bar = document.querySelector('[data-testid=appbar]')!.getBoundingClientRect();
      const date = document.querySelector('.today > .ds-appbar-sub')!.getBoundingClientRect();   // the line's BOX: the date span's own top moves 1-2 px with the engine's text metrics (WebKit 10, Chromium 8), the box is set by the CSS alone
      const strip = document.querySelector('.today > .ds-appbar-strip')!.getBoundingClientRect();
      const mid = Math.round(bar.bottom + 4);
      const bg = (document.elementsFromPoint(Math.round(innerWidth / 2), mid).map((e) => getComputedStyle(e).backgroundColor).find((c) => c !== 'rgba(0, 0, 0, 0)')) ?? 'none';
      return { gap: Math.round(date.top - bar.bottom), stripH: Math.round(strip.height), bg };
    });
    expect(m.stripH, 'the empty strip is at most the old 8 px gap').toBeLessThanOrEqual(8);
    expect(m.gap, 'bar to the date line box, as on main (8 px)').toBe(8);
    expect(lum(m.bg), 'the gap under the bar is dark, not a light stripe').toBeLessThan(0.1);
  });
}
