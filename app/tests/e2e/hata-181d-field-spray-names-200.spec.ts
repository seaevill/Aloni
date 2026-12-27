import { expect, test, type Page } from '@playwright/test';
import { loadDemoAndSettle } from './helpers/demo';
import { iphone } from './helpers/iphone';
import { goTab, openSettings } from './helpers/tabs';

// hata-181d (1): at 200 % text the field page cut active ingredient names inside the word («Διφενοκοναζ/όλη», «amyloliquefaci/ens»), in the header «last spray» and in the spraying lines of the timeline.
const WIDTHS = [320, 340, 360, 375, 390, 430, 440];
const NAMES = '.parcel-head [data-testid="detail-key-spray"], .parcel-timeline [data-testid="timeline-event"][data-kind="spray"]';

async function openFields(page: Page, lang: string, load: 'demo-load' | 'demo-season-load'): Promise<number> {
  await page.setViewportSize({ width: 375, height: 667 });
  await page.addInitScript((l) => localStorage.setItem('lang', l), lang);
  await iphone(page);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await openSettings(page); await loadDemoAndSettle(page, load);
  await goTab(page, 'parcels');
  await expect(page.getByTestId('parcel-open').first()).toBeVisible();
  return page.getByTestId('parcel-open').count();
}

/** Words drawn on two lines, and words that pass the right edge of their card. A word with its own hyphen or slash may wrap there. */
const broken = (page: Page) => page.getByTestId('parcel-detail').evaluate((box, selector) => {
  const out: string[] = [];
  for (const el of box.querySelectorAll(selector)) {
    const edge = el.closest('.card')!.getBoundingClientRect().right;
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    for (let node = walker.nextNode() as Text | null; node; node = walker.nextNode() as Text | null) {
      for (const m of node.data.matchAll(/\S+/g)) {
        const range = document.createRange();
        range.setStart(node, m.index); range.setEnd(node, m.index + m[0].length);
        const rects = [...range.getClientRects()].filter((r) => r.width > 0);
        if (new Set(rects.map((r) => Math.round(r.top))).size > 1 && !/[-/]/.test(m[0])) out.push(`split ${m[0]}`);
        if (rects.some((r) => r.right > edge + 0.5)) out.push(`outside ${m[0]}`);
      }
    }
  }
  return out;
}, NAMES);

for (const load of ['demo-load', 'demo-season-load'] as const) for (const lang of ['el', 'tr', 'en']) for (const sun of [false, true]) {
  test(`${load}, ${lang}, 200 % text${sun ? ', Daylight mode' : ''}: the field page cuts no spray name inside a word`, async ({ page }) => {
    test.slow();
    const fields = await openFields(page, lang, load);
    await page.addStyleTag({ content: 'html { font-size: 200%; } html[data-sun] { font-size: 225%; }' });
    if (sun) await page.evaluate(() => { document.documentElement.dataset.sun = ''; });
    let seen = 0;
    for (let i = 0; i < fields; i++) {
      await page.setViewportSize({ width: 375, height: 667 });
      await page.getByTestId('parcel-open').nth(i).click();
      await expect(page.getByTestId('parcel-detail')).toBeVisible();
      await expect(page.getByTestId('timeline-event').first()).toBeVisible();   // the history is read after the page is drawn (bekçi #1429 note 2)
      const all = page.getByTestId('timeline-all');
      if (await all.count()) await all.evaluate((b) => (b as HTMLElement).click());
      seen += await page.locator('[data-testid="timeline-event"][data-kind="spray"]').count();
      for (const width of WIDTHS) {
        await page.setViewportSize({ width, height: 667 });
        expect.soft(await broken(page), `field ${i}, ${width} px`).toEqual([]);
      }
      await page.getByTestId('detail-back').click();
    }
    expect(seen, 'the Demo has sprayed fields, or this test checks nothing').toBeGreaterThan(0);
  });
}

test('at normal text size the spray names keep the size of the text around them', async ({ page }) => {
  const fields = await openFields(page, 'el', 'demo-season-load');
  let seen = 0;
  for (let i = 0; i < fields; i++) {
    await page.setViewportSize({ width: 375, height: 667 });
    await page.getByTestId('parcel-open').nth(i).click();
    await expect(page.getByTestId('parcel-detail')).toBeVisible();
    for (const zoom of ['100%', '112.5%']) for (const width of [320, 375]) {
      await page.evaluate((z) => { document.documentElement.style.fontSize = z; }, zoom);
      await page.setViewportSize({ width, height: 667 });
      const sizes = await page.getByTestId('parcel-detail').evaluate((box, selector) => [...box.querySelectorAll(selector)].map((el) => [getComputedStyle(el).fontSize, getComputedStyle(el.parentElement!).fontSize]), NAMES);
      seen += sizes.length;
      for (const [own, around] of sizes) expect(own, `field ${i}, ${zoom}, ${width} px`).toBe(around);
    }
    await page.evaluate(() => { document.documentElement.style.fontSize = ''; });
    await page.getByTestId('detail-back').click();
  }
  expect(seen).toBeGreaterThan(0);
});
