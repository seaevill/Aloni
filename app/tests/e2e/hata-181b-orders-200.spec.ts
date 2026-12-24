import { expect, test, type Page } from '@playwright/test';
import { loadDemoAndSettle } from './helpers/demo';
import { iphone } from './helpers/iphone';
import { goTab, openSettings } from './helpers/tabs';

// hata-181b (1): at 200 % text Παραγγελίες slid sideways on every phone width (up to 61 px): the four week columns of «orders per week» were wider than the card, and crate numbers lay on top of crop names («Σπανάκι109»).
const WIDTHS = [320, 340, 359, 360, 375, 390, 430, 440];

async function open(page: Page, lang: string, large: boolean, sun: boolean): Promise<void> {
  await page.setViewportSize({ width: 375, height: 667 });
  await page.addInitScript((l) => localStorage.setItem('lang', l), lang);
  await iphone(page);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  if (large) await page.addStyleTag({ content: 'html { font-size: 200%; } html[data-sun] { font-size: 225%; }' });
  await openSettings(page); await loadDemoAndSettle(page, 'demo-season-load');
  await goTab(page, 'orders');
  if (sun) await page.evaluate(() => { document.documentElement.dataset.sun = ''; });
  await expect(page.getByTestId('fourweeks-row').first()).toBeVisible();
  await expect(page.getByTestId('today-numbers')).toBeVisible();
}

/** Words of the table that leave their own name / number box (that is how one column lies on the next) or are broken over two lines. */
const spills = (page: Page) => page.getByTestId('fourweeks').evaluate((box) => {
  const out: string[] = [];
  for (const el of box.querySelectorAll('[role="rowheader"], [role="cell"], [role="columnheader"] span')) {
    const own = el.getBoundingClientRect();
    if (own.width <= 1) continue;   // the column headings are hidden from sight in the stacked layout
    const node = document.createTreeWalker(el, NodeFilter.SHOW_TEXT).nextNode() as Text;
    for (const m of node.data.matchAll(/[^ ]+/g)) {   // a number with its unit, or a date, holds together on a non-breaking space
      const range = document.createRange();
      range.setStart(node, m.index); range.setEnd(node, m.index + m[0].length);
      const rects = [...range.getClientRects()];
      if (rects.some((r) => r.right > own.right + 0.5 || r.right > innerWidth + 0.5)) out.push(`spills: ${m[0]}`);
      if (new Set(rects.map((r) => Math.round(r.top))).size > 1) out.push(`split: ${m[0]}`);
    }
  }
  return out;
});

for (const lang of ['el', 'tr', 'en', 'hi']) for (const sun of [false, true]) {
  const name = `${lang}, 200 % text${sun ? ', Daylight mode' : ''}`;
  test(`${name}: Παραγγελίες is not wider than the phone and each week's number stays readable`, async ({ page }) => {
    await open(page, lang, true, sun);
    const weeks = await page.getByTestId('fourweeks-head').evaluateAll((els) => els.map((e) => e.getAttribute('aria-label')));
    for (const width of WIDTHS) {
      await page.setViewportSize({ width, height: 667 });
      await expect.soft.poll(() => page.evaluate(() => document.documentElement.scrollWidth - innerWidth), { message: `${width}: sideways`, timeout: 2000 }).toBeLessThanOrEqual(0);
      expect.soft(await spills(page), `${width}: table text`).toEqual([]);
      // stacked: every number carries the date of its week, in the order of the columns
      const shown = await page.getByTestId('fourweeks-row').first().getByTestId('fourweeks-cell').evaluateAll((els) => els.map((e) => getComputedStyle(e, '::before').content.replace(/^"|"$/g, '')));
      expect.soft(shown, `${width}: the week beside each number`).toEqual(weeks);
    }
  });
}

test('normal text size keeps the four columns', async ({ page }) => {
  await open(page, 'el', false, false);
  for (const width of WIDTHS) {
    await page.setViewportSize({ width, height: 667 });
    const head = page.getByTestId('fourweeks-head');
    await expect(head.first()).toBeVisible();
    const tops = await head.evaluateAll((els) => els.map((e) => Math.round(e.getBoundingClientRect().top)));
    expect.soft(new Set(tops).size, `${width}: one heading row`).toBe(1);
    expect.soft((await head.first().boundingBox())!.width, `${width}: headings shown`).toBeGreaterThan(20);
    expect.soft(await page.getByTestId('fourweeks-cell').first().evaluate((e) => getComputedStyle(e, '::before').content), `${width}: no date beside the number`).toBe('none');
  }
});
