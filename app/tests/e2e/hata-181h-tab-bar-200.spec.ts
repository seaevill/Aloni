import { expect, test, type Page } from '@playwright/test';
import { iphone } from './helpers/iphone';

// hata-181h (2): at large text the five tab labels broke in the middle of the word («Σήμερ|α», «Παραγγελ|ίες») or, with Daylight mode on a narrow phone, were cut.
const WIDTHS = [320, 340, 359, 360, 375, 390, 430, 440];

async function open(page: Page, lang: string) {
  await page.setViewportSize({ width: 375, height: 667 });
  await page.addInitScript((l) => localStorage.setItem('lang', l), lang);
  await iphone(page);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(page.locator('html')).toHaveAttribute('lang', lang);
  await expect(page.locator('nav.tabs .lbl')).toHaveCount(5);
  await page.addStyleTag({ content: 'html { font-size: var(--zoom, 100%); } html[data-sun] { font-size: calc(var(--zoom, 100%) * 1.125); }' });
}

const set = async (page: Page, sun: boolean, zoom: string, width: number) => {
  await page.evaluate(([s, z]) => { document.documentElement.toggleAttribute('data-sun', s === '1'); document.documentElement.style.setProperty('--zoom', z); }, [sun ? '1' : '', zoom]);
  await page.setViewportSize({ width, height: 667 });
};

/** Labels drawn on two lines, past an edge of their tab, or smaller than the normal 14 px. */
const broken = (page: Page) => page.locator('nav.tabs').evaluate((nav) => {
  const out: string[] = [];
  for (const b of nav.querySelectorAll('button')) {
    const label = b.querySelector('.lbl')!;
    const range = document.createRange(); range.selectNodeContents(label);
    const rects = [...range.getClientRects()].filter((r) => r.width > 0);
    const box = b.getBoundingClientRect();
    if (!rects.length) out.push(`no text in «${label.textContent}»`);
    if (new Set(rects.map((r) => Math.round(r.top))).size > 1) out.push(`split «${label.textContent}»`);
    if (rects.some((r) => r.left < box.left - 0.5 || r.right > box.right + 0.5)) out.push(`cut «${label.textContent}»`);
    if (parseFloat(getComputedStyle(label).fontSize) < 13.99) out.push(`small «${label.textContent}»`);
  }
  if (document.documentElement.scrollWidth > innerWidth) out.push('the page slides sideways');
  return out;
});

/** The bar with and without the rule of hata-181h (2): font size and box of everything in it. */
const withAndWithout = (page: Page) => page.locator('nav.tabs').evaluate((nav) => {
  const read = () => [nav, ...nav.querySelectorAll('*')].map((el) => {
    const r = el.getBoundingClientRect();
    return `${el.tagName} ${Math.round(parseFloat(getComputedStyle(el).fontSize) * 10)} ${[r.x, r.y, r.width, r.height].map((n) => Math.round(n * 10)).join(' ')}`;
  });
  const limited = read();
  const off = document.createElement('style');
  off.textContent = 'html nav.tabs button { font-size:var(--fs-14) !important; } @media (max-width:359px) { html[data-sun] nav.tabs button { font-size:calc(var(--fs-14) / 1.125) !important; } }';
  document.head.append(off);
  const free = read();
  off.remove();
  return { limited, free };
});

for (const lang of ['el', 'tr', 'en']) {
  test(`${lang}: no tab label is split or cut from 100 % to 200 % text, Daylight mode off and on`, async ({ page }) => {
    test.slow();
    await open(page, lang);
    for (const sun of [false, true]) for (const zoom of ['100%', '112.5%', '125%', '150%', '175%', '200%']) for (const width of WIDTHS) {
      await set(page, sun, zoom, width);
      expect.soft(await broken(page), `${sun ? 'Daylight, ' : ''}${zoom}, ${width} px`).toEqual([]);
    }
  });

  test(`${lang}: at normal text size the tab bar is as it was`, async ({ page }) => {
    await open(page, lang);
    // 112.5 %: Greek labels below 360 px (any mode) and up to 375 px (Daylight mode) were already broken there, so they are not compared
    for (const sun of [false, true]) for (const zoom of ['100%', '112.5%']) for (const width of WIDTHS) {
      if (lang === 'el' && zoom === '112.5%' && width < (sun ? 390 : 360)) continue;
      await set(page, sun, zoom, width);
      const { limited, free } = await withAndWithout(page);
      expect(limited, `${sun ? 'Daylight, ' : ''}${zoom}, ${width} px`).toEqual(free);
    }
  });
}
