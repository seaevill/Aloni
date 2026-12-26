import { expect, test, type Page } from '@playwright/test';
import { loadDemoAndSettle } from './helpers/demo';
import { iphone } from './helpers/iphone';
import { goTab, openSettings } from './helpers/tabs';

// hata-181g (1): in Παραγγελίες «orders per week» the four date headings were wider than their columns and lay on each other while the table still has four columns
// (day and month were glued together): at 100 % text on narrow phones, and up to 440 px at 112.5–137.5 %. No font size changes; a heading that does not fit takes one more line.
const WIDTHS = [320, 340, 360, 375, 390, 412, 430, 440];
const SIZES = [100, 112.5, 125, 137.5];

async function open(page: Page, lang: string, sun: boolean): Promise<void> {
  await page.setViewportSize({ width: 375, height: 667 });
  await page.addInitScript((l) => localStorage.setItem('lang', l), lang);
  await iphone(page);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await openSettings(page); await loadDemoAndSettle(page, 'demo-season-load');
  await goTab(page, 'orders');
  if (sun) await page.evaluate(() => { document.documentElement.dataset.sun = ''; });
  await expect(page.getByTestId('fourweeks-row').first()).toBeVisible();
  await expect(page.getByTestId('today-numbers')).toBeVisible();
}

/** Words of the visible date headings that leave their own column or are broken over two lines. Up to 1 px past the column is let into the 8 px gap (see the last tests below). */
const spills = (page: Page) => page.getByTestId('fourweeks').evaluate((box) => {
  const out: string[] = [];
  for (const el of box.querySelectorAll('[role="columnheader"] span')) {
    const own = el.parentElement!.getBoundingClientRect();   // the column
    if (own.width <= 1) continue;   // the column headings are hidden from sight in the stacked layout
    const node = document.createTreeWalker(el, NodeFilter.SHOW_TEXT).nextNode() as Text;
    for (const m of node.data.matchAll(/[^ ]+/g)) {   // two words are only ever separated at a space
      const range = document.createRange();
      range.setStart(node, m.index); range.setEnd(node, m.index + m[0].length);
      const rects = [...range.getClientRects()];
      if (rects.some((r) => r.right > own.right + 1)) out.push(`spills: ${m[0]} ${Math.round(Math.max(...rects.map((r) => r.width)))}/${Math.round(own.width)}`);
      if (new Set(rects.map((r) => Math.round(r.top))).size > 1) out.push(`split: ${m[0]}`);
    }
  }
  return out;
});

for (const lang of ['el', 'tr', 'en', 'hi']) for (const sun of [false, true]) {
  test(`${lang}${sun ? ', Daylight mode' : ''}: each week heading stays inside its own column at 100–137.5 % text`, async ({ page }) => {
    await open(page, lang, sun);
    for (const size of SIZES) {
      await page.evaluate((s) => { document.documentElement.style.fontSize = `${document.documentElement.hasAttribute('data-sun') ? s * 1.125 : s}%`; }, size);
      for (const width of WIDTHS) {
        await page.setViewportSize({ width, height: 667 });
        const at = `${size} %, ${width}`;
        expect.soft(await spills(page), `${at}: date headings`).toEqual([]);
        const heads = await page.getByTestId('fourweeks-head').evaluateAll((els) => els.map((e) => ({
          stacked: getComputedStyle(e.parentElement!).position === 'absolute', top: Math.round(e.getBoundingClientRect().top), shown: (e as HTMLElement).innerText.replace(/\s+/g, ' ').trim(), label: e.getAttribute('aria-label')!.replace(/\s+/g, ' '),
          rem: parseFloat(getComputedStyle(e).fontSize) / parseFloat(getComputedStyle(document.documentElement).fontSize),
        })));
        if (heads[0]!.stacked) continue;   // one crop under the other (17rem and less): the headings are out of sight, for screen readers only
        expect.soft(new Set(heads.map((h) => h.top)).size, `${at}: the headings start on one line`).toBe(1);
        for (const h of heads) {
          expect.soft(h.shown, `${at}: the whole date is still shown`).toBe(h.label);
          expect.soft(h.rem, `${at}: the heading is not made smaller`).toBeCloseTo(14 / 16, 3);
        }
      }
    }
  });
}

// bekçi RED, round 1: on these screens the date is wider than its column only by a fraction of a pixel. It was one line on main and stays one line, so the table does not move.
for (const { lang, sun, size, width } of [
  { lang: 'en', sun: false, size: 112.5, width: 390 }, { lang: 'en', sun: true, size: 100, width: 390 },
  { lang: 'en', sun: true, size: 112.5, width: 430 }, { lang: 'hi', sun: false, size: 125, width: 440 },
]) {
  test(`${lang}${sun ? ', Daylight mode' : ''}, ${size} %, ${width}: a date that only just fits keeps the heading row as tall as with a glued date`, async ({ page }) => {
    await open(page, lang, sun);
    await page.evaluate((s) => { document.documentElement.style.fontSize = `${document.documentElement.hasAttribute('data-sun') ? s * 1.125 : s}%`; }, size);
    await page.setViewportSize({ width, height: 667 });
    await page.evaluate(() => document.fonts.ready);
    const { now, glued, over } = await page.getByTestId('fourweeks').evaluate((box) => {
      const row = box.querySelector('.fw-row') as HTMLElement;
      const height = () => row.getBoundingClientRect().height;
      const now = height();
      // the glued form (day and month on a non-breaking space) is what was there before: measured in the same page, then put back
      const dates = [...row.querySelectorAll('strong > span:last-child')] as HTMLElement[];
      const before = dates.map((d) => d.textContent!);
      dates.forEach((d) => { d.textContent = d.textContent!.replace(/ /g, '\u00A0'); });
      const glued = height();
      const over = Math.max(...dates.map((d) => { const r = document.createRange(); r.selectNodeContents(d); return r.getBoundingClientRect().width - d.parentElement!.getBoundingClientRect().width; }));
      dates.forEach((d, i) => { d.textContent = before[i]!; });
      return { now, glued, over };
    });
    expect(over, 'this screen is still the only-just case (1 px at most over the column)').toBeLessThanOrEqual(1);
    expect(now, `heading row (date ${over.toFixed(2)} px over its column)`).toBeCloseTo(glued, 1);
  });
}
