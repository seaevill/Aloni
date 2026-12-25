import { expect, test, type Page } from '@playwright/test';
import { loadDemoAndSettle } from './helpers/demo';
import { iphone } from './helpers/iphone';
import { goTab, openSettings } from './helpers/tabs';

// hata-184: between 112.5 % and 200 % text Σήμερα slid sideways (the four weather tiles, up to 83 px), the wait sentence of the cut card stood one letter under the other,
// the active ingredient «Αζοξυστροβίνη» broke in the middle and the re-entry line reached past its card. Every size of the range is walked, in one page per language and mode.
const WIDTHS = [320, 340, 360, 375, 390, 430, 440];
const SIZES = [112.5, 125, 137.5, 150, 175, 200];
const GUARD_SIZES = [100, 106.25, 108, 110, 112.5];
const GUARD_WIDTHS = [320, 326, 339, 340, 360, 375, 380, 390, 393, 396, 430, 440];

async function open(page: Page, lang: string, sun: boolean): Promise<void> {
  await page.setViewportSize({ width: 375, height: 800 });
  await page.clock.setFixedTime(new Date('2026-11-20T15:00:00Z'));
  await page.addInitScript((l) => localStorage.setItem('lang', l), lang);
  await iphone(page);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await openSettings(page); await loadDemoAndSettle(page, 'demo-season-load');
  await goTab(page, 'today');
  if (sun) await page.evaluate(() => { document.documentElement.dataset.sun = ''; });
  await expect(page.getByTestId('cut-note')).toBeVisible();
  await page.getByTestId('today-who-more').locator('summary').click();
  await expect(page.getByTestId('today-done-row').first()).toBeVisible();
  await expect(page.getByTestId('rei-line').first()).toBeVisible();
  await expect(page.getByTestId('wx-tile').first()).toBeVisible();
}

/** Words of the watched parts that are broken over two lines or reach past the box that holds them; a tile value that reaches past its tile. */
const broken = (page: Page) => page.evaluate(() => {
  const out: string[] = [];
  const watched: [string, string][] = [['[data-testid="cut-note"]', '.cut-card'], ['[data-testid="today-done-row"] .ds-row-title', '.card'], ['[data-testid="rei-line"] .badge', '[data-testid="rei-line"]'], ['.wx-val', '.wx-tile'], ['.wx-cap', '.wx-tile']];
  for (const [part, box] of watched) for (const el of document.querySelectorAll(part)) {
    const edge = el.closest(box)!.getBoundingClientRect().right + 0.5;
    const walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    for (let node = walk.nextNode() as Text | null; node; node = walk.nextNode() as Text | null) {
      for (const m of node.data.matchAll(/[^\s\-–]+/g)) {
        const range = document.createRange();
        range.setStart(node, m.index); range.setEnd(node, m.index + m[0].length);
        const rects = [...range.getClientRects()].filter((r) => r.width > 0.5);
        if (new Set(rects.map((r) => Math.round(r.top / 8))).size > 1) out.push(`split «${m[0]}»`);
        if (rects.some((r) => r.right > edge || r.right > innerWidth)) out.push(`past «${m[0]}»`);
      }
    }
  }
  return out;
});

async function resize(page: Page, width: number, size: number): Promise<void> {
  await page.setViewportSize({ width, height: 800 });
  await page.evaluate((p) => { document.documentElement.style.fontSize = `${document.documentElement.dataset.sun === undefined ? p : p * 1.125}%`; }, size);
}

/** How many lines the four weather tiles and the five days take. */
const rows = (page: Page) => page.evaluate(() => ['.wx-card.full .wx-tile', '.wx-card.full .wx-row .d'].map((part) => new Set([...document.querySelectorAll(part)].map((e) => Math.round(e.getBoundingClientRect().top))).size));

for (const lang of ['el', 'tr', 'en']) for (const sun of [false, true]) {
  test(`${lang}${sun ? ', Daylight mode' : ''}: at 112.5–200 % text Σήμερα does not slide sideways and keeps the waiting information whole`, async ({ page }) => {
    test.setTimeout(120_000);
    await open(page, lang, sun);
    // the guard of the other side: from 100 to 112.5 % of the mode's own text size, where the four tiles and the five days stood in ONE row each before, they still do
    for (const size of GUARD_SIZES) for (const width of GUARD_WIDTHS) {
      if (sun && size === 112.5 && width === 320) continue;   // there one row was 12 px wider than the phone
      await resize(page, width, size);
      expect.soft(await rows(page), `${size} % ${width}: rows`).toEqual([1, 1]);
    }
    for (const size of SIZES) for (const width of WIDTHS) {
      await resize(page, width, size);
      await expect.soft.poll(() => page.evaluate(() => document.documentElement.scrollWidth - innerWidth), { message: `${size} % ${width}: sideways`, timeout: 2000 }).toBeLessThanOrEqual(0);
      expect.soft(await broken(page), `${size} % ${width}`).toEqual([]);
    }
  });
}
