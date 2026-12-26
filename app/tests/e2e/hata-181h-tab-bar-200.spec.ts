import { expect, test, type Page } from '@playwright/test';
import { iphone } from './helpers/iphone';

// hata-181h (2): at large text the five tab labels broke in the middle of the word («Σήμερ|α», «Παραγγελ|ίες») or, with Daylight mode on a narrow phone, were cut.
// the widths around which the labels stop fitting at 112.5 % on their own (337, 345, 382) are among them
const WIDTHS = [320, 336, 337, 340, 344, 345, 350, 353, 359, 360, 375, 381, 382, 385, 389, 390, 430, 440];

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
  await settle(page);
};

/** The labels are measured again on the frame after a size changes. */
const settle = (page: Page) => page.evaluate(() => new Promise<void>((done) => { let n = 3; const next = () => (n-- ? requestAnimationFrame(next) : done()); next(); }));

/** Labels drawn on two lines, past an edge of their tab, or smaller than the normal 14 px; with every tab in turn as the selected (bold) one. */
const broken = (page: Page) => page.locator('nav.tabs').evaluate((nav) => {
  const out = new Set<string>();
  const tabs = [...nav.querySelectorAll('button')];
  const was = tabs.map((b) => b.getAttribute('aria-current'));
  tabs.forEach((selected) => {
    tabs.forEach((b) => b.toggleAttribute('aria-current', false));
    selected.setAttribute('aria-current', 'page');
    for (const b of tabs) {
      const label = b.querySelector('.lbl')!;
      const range = document.createRange(); range.selectNodeContents(label);
      const rects = [...range.getClientRects()].filter((r) => r.width > 0);
      const box = b.getBoundingClientRect();
      if (!rects.length) out.add(`no text in «${label.textContent}»`);
      if (new Set(rects.map((r) => Math.round(r.top))).size > 1) out.add(`split «${label.textContent}»`);
      if (rects.some((r) => r.left < box.left - 0.5 || r.right > box.right + 0.5)) out.add(`cut «${label.textContent}»`);
      if (parseFloat(getComputedStyle(label).fontSize) < 13.99) out.add(`small «${label.textContent}»`);
    }
  });
  tabs.forEach((b, i) => { b.toggleAttribute('aria-current', false); if (was[i]) b.setAttribute('aria-current', was[i]!); });
  if (document.documentElement.scrollWidth > innerWidth) out.add('the page slides sideways');
  return [...out];
});

/** The sizes main had: the two button rules, over whatever tabFit.ts set on the buttons. */
const MAIN = 'html nav.tabs button { font-size:var(--fs-14) !important; } @media (max-width:359px) { html[data-sun] nav.tabs button { font-size:calc(var(--fs-14) / 1.125) !important; } }';

/** Font size and box of everything in the bar. */
const bar = (page: Page) => page.locator('nav.tabs').evaluate((nav) => [nav, ...nav.querySelectorAll('*')].map((el) => {
  const r = el.getBoundingClientRect();
  return `${el.tagName} ${Math.round(parseFloat(getComputedStyle(el).fontSize) * 10)} ${[r.x, r.y, r.width, r.height].map((n) => Math.round(n * 10)).join(' ')}`;
}));

// Greek (the longest names) is drawn at every width; the other languages at a few, to keep the CI shard short
const FEW = [320, 344, 375, 390, 440];

for (const lang of ['el', 'tr', 'en', 'hi']) {
  const widths = lang === 'el' ? WIDTHS : FEW;
  test(`${lang}: no tab label is split or cut from 100 % to 200 % text, Daylight mode off and on`, async ({ page }) => {
    test.slow();
    await open(page, lang);
    for (const sun of [false, true]) for (const zoom of ['100%', '112.5%', '125%', '150%', '175%', '200%']) for (const width of widths) {
      await set(page, sun, zoom, width);
      expect.soft(await broken(page), `${sun ? 'Daylight, ' : ''}${zoom}, ${width} px`).toEqual([]);
    }
  });

  test(`${lang}: at 100 % and 112.5 % text, wherever the labels fitted without the limit, the tab bar is as it was`, async ({ page }) => {
    test.slow();
    await open(page, lang);
    let compared = 0;
    for (const sun of [false, true]) for (const zoom of ['100%', '112.5%']) for (const width of widths) {
      await set(page, sun, zoom, width);
      const limited = await bar(page);
      const off = await page.addStyleTag({ content: MAIN });
      await settle(page);
      const fitted = (await broken(page)).length === 0;
      const free = await bar(page);
      await off.evaluate((el) => (el as HTMLElement).remove());
      await settle(page);
      if (!fitted) continue;   // already split or cut without the limit: the only places it may change what is drawn
      compared++;
      expect.soft(limited, `${sun ? 'Daylight, ' : ''}${zoom}, ${width} px`).toEqual(free);
    }
    expect(compared).toBeGreaterThanOrEqual(2 * widths.length);   // every 100 % case at least
  });
}

test('the labels are measured again when Daylight mode, the text size or the language changes, and go back to their normal size when there is room', async ({ page }) => {
  await open(page, 'el');
  const size = () => page.locator('nav.tabs [data-tab="orders"]').evaluate((b) => parseFloat(getComputedStyle(b).fontSize));
  await set(page, false, '200%', 320);
  expect(await size()).toBeLessThan(16);
  await set(page, false, '200%', 440);
  expect(await size()).toBeGreaterThan(18);
  await set(page, false, '100%', 440);
  expect(await size()).toBe(14);
  await set(page, true, '100%', 440);
  expect(await size()).toBe(15.75);
  await page.locator('nav.tabs [data-tab="more"]').click();
  await set(page, false, '200%', 375);
  const greek = await size();
  await page.getByRole('button', { name: 'EN', exact: true }).click();
  await expect(page.locator('nav.tabs [data-tab="orders"] .lbl')).toHaveText('Orders');
  await settle(page);
  expect(await size()).toBeGreaterThan(greek);
});
