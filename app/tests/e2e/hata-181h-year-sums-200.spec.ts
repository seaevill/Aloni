import { expect, test, type Page } from '@playwright/test';
import { loadDemoAndSettle } from './helpers/demo';
import { iphone } from './helpers/iphone';
import { settleDrawn } from './helpers/settle';
import { openSettings } from './helpers/tabs';

// hata-181h (8), «last year» on a crop's page at large text: the Turkish «bilinmiyor» split in the middle in the three sums side by side (bekçi #1447 note H; main too).
// 320, 341, 369 and 397 px are where main split it; the rest are ordinary phones and band edges.
const WIDTHS = [320, 326, 327, 341, 355, 360, 369, 375, 384, 397, 413, 430, 440];
const SIZES = [100, 112.5, 125, 137.5, 150, 175, 200];

async function open(page: Page, lang: string): Promise<void> {
  await page.setViewportSize({ width: 375, height: 800 });
  await page.clock.setFixedTime(new Date('2026-11-20T15:00:00Z'));
  await page.addInitScript((l) => localStorage.setItem('lang', l), lang);
  await iphone(page);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await openSettings(page);
  await loadDemoAndSettle(page, 'demo-season-load');
  await page.locator('nav.tabs [data-tab="crops"]').click();
  await page.getByTestId('crop-open').first().click();
  await settleDrawn(page);
  await page.getByTestId('crop-history').evaluate((d) => { (d as HTMLDetailsElement).open = true; });
  await expect(page.getByTestId('year-compare')).toBeVisible();
  await expect(page.getByTestId('year-nolast')).toBeVisible();   // two of the three sums say «unknown»
}

const resize = async (page: Page, width: number, size: number, sun: boolean): Promise<void> => {
  await page.setViewportSize({ width, height: 800 });
  await page.evaluate(([s, sn]) => { document.documentElement.toggleAttribute('data-sun', sn as boolean); document.documentElement.style.fontSize = `${(s as number) * (sn ? 1.125 : 1)}%`; }, [size, sun] as const);
};

/** The sums as drawn here, and with the three fixed thirds of main (one column in a card of 14rem or less): what is split or outside, and where every element is. */
const look = (page: Page) => page.getByTestId('year-compare').evaluate((card) => {
  const read = () => {
    const bad: string[] = [];
    for (const el of card.querySelectorAll('.yearcmp-sums small, .yearcmp-sums strong')) {
      const node = el.firstChild as Text;
      const box = el.parentElement!.getBoundingClientRect();
      for (const m of node.data.matchAll(/\S+/g)) {
        const range = document.createRange();
        range.setStart(node, m.index); range.setEnd(node, m.index + m[0].length);
        const rects = [...range.getClientRects()].filter((r) => r.width > 0.5);
        if (new Set(rects.map((r) => Math.round(r.top))).size > 1) bad.push(`split «${m[0]}»`);
        if (rects.some((r) => r.right > box.right + 0.5)) bad.push(`outside «${m[0]}»`);
      }
    }
    if (document.documentElement.scrollWidth > innerWidth) bad.push('the page slides sideways');
    const boxes = [card, ...card.querySelectorAll('*')].map((el) => { const r = el.getBoundingClientRect(); return `${el.tagName} ${getComputedStyle(el).fontSize} ${[r.x, r.y, r.width, r.height].map(Math.round).join(' ')}`; });
    return { bad, boxes };
  };
  const here = read();
  const style = getComputedStyle(card);
  const inner = card.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
  const narrow = inner <= 14 * parseFloat(getComputedStyle(document.documentElement).fontSize);
  const off = document.createElement('style');
  off.textContent = `.yearcmp > .yearcmp-sums { display:grid !important; grid-template-columns:${narrow ? 'minmax(0, 1fr)' : 'repeat(3, 1fr)'} !important; } .yearcmp-sums > div { min-width:auto !important; } .yearcmp-sums :is(small, strong) { overflow-wrap:anywhere !important; }`;
  document.head.append(off);
  const main = read();
  off.remove();
  return { here, main };
});

for (const lang of ['tr', 'el', 'en', 'hi']) for (const sun of [false, true]) {
  test(`${lang}${sun ? ', Daylight mode' : ''}: the year sums keep their words whole at every text size, and stay as on main where main was whole`, async ({ page }) => {
    test.setTimeout(120_000);
    await open(page, lang);
    for (const size of SIZES) for (const width of WIDTHS) {
      await resize(page, width, size, sun);
      const { here, main } = await look(page);
      const at = `${size} %, ${width} px`;
      expect.soft(here.bad, at).toEqual([]);
      if (main.bad.length === 0) expect.soft(here.boxes, `${at}: as on main`).toEqual(main.boxes);
    }
  });
}
