import { expect, test, type Page } from '@playwright/test';
import { loadDemoAndSettle } from './helpers/demo';
import { iphone } from './helpers/iphone';
import { goTab, openSettings } from './helpers/tabs';

// hata-181c (1): at 200 % text Σήμερα slid sideways on a 320 px phone (up to 40 px): the «ordered for tomorrow: …» line did not fit beside its chevron, and in Daylight mode a day of the weather card («Κυρ 22») was a few px wider than its column.
const WIDTHS = [320, 340, 359, 360, 361, 375, 390, 430, 440];

async function open(page: Page, lang: string, sun: boolean, instant: string): Promise<void> {
  await page.setViewportSize({ width: 375, height: 667 });
  await page.clock.setFixedTime(new Date(instant));   // an Athens afternoon: the line is about tomorrow
  await page.addInitScript((l) => localStorage.setItem('lang', l), lang);
  await iphone(page);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.addStyleTag({ content: 'html { font-size: 200%; } html[data-sun] { font-size: 225%; }' });
  await openSettings(page); await loadDemoAndSettle(page, 'demo-season-load');
  await goTab(page, 'today');
  if (sun) await page.evaluate(() => { document.documentElement.dataset.sun = ''; });
  await expect(page.getByTestId('loads-line')).toHaveAttribute('data-state', 'ordered');
}

/** Words of the line that reach past the text box of their card. */
const spills = (page: Page) => page.getByTestId('loads-line').evaluate((line) => {
  const edge = line.getBoundingClientRect().right - parseFloat(getComputedStyle(line).paddingRight) + 0.5;
  const walk = document.createTreeWalker(line, NodeFilter.SHOW_TEXT);
  const out: string[] = [];
  for (let node = walk.nextNode() as Text | null; node; node = walk.nextNode() as Text | null) {
    for (const m of node.data.matchAll(/\S+/g)) {
      const range = document.createRange();
      range.setStart(node, m.index); range.setEnd(node, m.index + m[0].length);
      if ([...range.getClientRects()].some((r) => r.right > edge)) out.push(m[0]);
    }
  }
  return out;
});

/** Weather days whose name and date are wider than their column. */
const wideDays = (page: Page) => page.locator('.wx-card.full .wx-row .d .dn').evaluateAll((els) => els.filter((e) => e.getClientRects().length && e.scrollWidth > e.clientWidth).map((e) => e.textContent));

// two starting days, so that every day name of the week is on the weather card once
for (const instant of ['2026-11-20T15:00:00Z', '2026-11-23T15:00:00Z']) for (const lang of ['el', 'tr', 'en']) for (const sun of [false, true]) {
  test(`${lang}, ${instant.slice(0, 10)}, 200 % text${sun ? ', Daylight mode' : ''}: the Σήμερα order line and weather days stay inside the phone`, async ({ page }) => {
    await open(page, lang, sun, instant);
    for (const width of WIDTHS) {
      await page.setViewportSize({ width, height: 667 });
      await expect.soft.poll(() => page.evaluate(() => document.documentElement.scrollWidth - innerWidth), { message: `${width}: sideways`, timeout: 2000 }).toBeLessThanOrEqual(0);
      expect.soft(await spills(page), `${width}: line text`).toEqual([]);
      expect.soft(await wideDays(page), `${width}: weather days`).toEqual([]);
    }
  });
}
