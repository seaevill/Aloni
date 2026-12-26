import { expect, test, type Page } from '@playwright/test';
import { loadDemoAndSettle } from './helpers/demo';
import { iphone } from './helpers/iphone';
import { settleDrawn } from './helpers/settle';
import { openSettings } from './helpers/tabs';

// hata-181f (3): at 200 % text a crop's page broke words in the middle: the crop name, the status chip of a planting, the wait line and the ingredient name of the last spraying.
const WIDTHS = [320, 340, 360, 375, 390, 430, 440];

async function open(page: Page, lang: string, button: 'demo-load' | 'demo-season-load') {
  await page.setViewportSize({ width: 375, height: 667 });
  await page.addInitScript((l) => localStorage.setItem('lang', l), lang);
  await iphone(page);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await openSettings(page);
  await loadDemoAndSettle(page, button);
  await page.locator('nav.tabs [data-tab="crops"]').click();
  await expect(page.getByTestId('crop-open').first()).toBeVisible();
}

/** Opens every crop in turn and calls `visit` on its page, once the plantings are drawn. */
async function eachCrop(page: Page, visit: (name: string) => Promise<void>) {
  const count = await page.getByTestId('crop-open').count();
  expect(count).toBeGreaterThan(5);
  for (let i = 0; i < count; i++) {
    await page.setViewportSize({ width: 375, height: 667 });
    await page.getByTestId('crop-open').nth(i).click();
    const detail = page.getByTestId('crop-detail');
    await expect(detail.getByTestId('detail-lastspray').or(detail.getByTestId('detail-nospray'))).toHaveCount(1);
    await settleDrawn(page);   // «no sprays» shows until the rows are read
    await visit((await detail.locator('h1').textContent()) ?? '');
    await page.getByTestId('detail-back').click();
  }
}

/** Words of the top of the page, the plantings and the last spraying drawn on two lines, or past an edge of their box. A word with its own hyphen or slash may wrap there. */
const broken = (page: Page) => page.getByTestId('crop-detail').evaluate((screen) => {
  const out: string[] = [];
  let words = 0;
  for (const part of screen.querySelectorAll('.crop-detail-hero, .crop-status, .crop-planting-row, [data-testid="detail-lastspray"]')) {
    const walker = document.createTreeWalker(part, NodeFilter.SHOW_TEXT);
    for (let node = walker.nextNode() as Text | null; node; node = walker.nextNode() as Text | null) {
      const b = node.parentElement!.closest('button, .card, header, p')!.getBoundingClientRect();
      for (const m of node.data.matchAll(/\S+/g)) {
        const range = document.createRange();
        range.setStart(node, m.index); range.setEnd(node, m.index + m[0].length);
        const rects = [...range.getClientRects()].filter((r) => r.width > 0);
        if (rects.length) words++;
        if (new Set(rects.map((r) => Math.round(r.top))).size > 1 && !/[-/]/.test(m[0])) out.push(`split «${m[0]}»`);
        if (rects.some((r) => r.right > b.right + 0.5 || r.left < b.left - 0.5)) out.push(`outside «${m[0]}»`);
      }
    }
  }
  if (words < 3) out.push(`only ${words} words seen`);
  if (document.documentElement.scrollWidth > innerWidth) out.push('the page slides sideways');
  return [...new Set(out)];
});

const zoomable = 'html { font-size: var(--zoom, 100%); } html[data-sun] { font-size: calc(var(--zoom, 100%) * 1.125); }';

// Not every combination: the CI job has a time limit. Each language runs in both modes, and each mode and each Demo is met.
for (const [lang, demo, sun] of [
  ['el', 'demo-season-load', false], ['el', 'demo-load', true],
  ['tr', 'demo-load', false], ['tr', 'demo-season-load', true],
  ['en', 'demo-season-load', false], ['en', 'demo-load', true],
] as const) {
  test(`${lang}, ${demo}${sun ? ', Daylight mode' : ''}: no word of a crop's page is cut at large text`, async ({ page }) => {
    test.slow();
    await open(page, lang, demo);
    await page.addStyleTag({ content: zoomable });
    if (sun) await page.evaluate(() => { document.documentElement.dataset.sun = ''; });
    await eachCrop(page, async (name) => {
      for (const zoom of ['125%', '150%', '200%']) {
        await page.evaluate((z) => document.documentElement.style.setProperty('--zoom', z), zoom);
        for (const width of WIDTHS) {
          await page.setViewportSize({ width, height: 667 });
          expect.soft(await broken(page), `${name}, ${zoom}, ${width} px`).toEqual([]);
        }
      }
      await page.evaluate(() => document.documentElement.style.setProperty('--zoom', '100%'));
    });
  });
}

test('at normal text size no word is cut and nothing moves or changes size', async ({ page }) => {
  test.slow();
  await open(page, 'el', 'demo-season-load');
  await page.addStyleTag({ content: zoomable });
  await eachCrop(page, async (name) => {
    for (const size of ['100%', '112.5%']) for (const width of WIDTHS) {
      await page.evaluate((z) => document.documentElement.style.setProperty('--zoom', z), size);
      await page.setViewportSize({ width, height: 667 });
      expect(await broken(page), `${name}, ${size}, ${width} px`).toEqual([]);
      // the page with and without the rules of hata-181f (3): the same
      const [limited, free] = await page.getByTestId('crop-detail').evaluate((screen) => {
        const read = () => [...screen.querySelectorAll('*')].map((el) => {
          const r = el.getBoundingClientRect();
          return `${el.tagName} ${getComputedStyle(el).fontSize} ${[r.x, r.y, r.width, r.height].map(Math.round).join(' ')}`;
        });
        const limited = read();
        const off = document.createElement('style');
        off.textContent = '.detail .crop-detail-hero { flex-wrap:nowrap !important; container-type:normal !important; } .detail .crop-detail-name { flex:0 1 auto !important; min-width:0 !important; }'
          + ' .detail .crop-detail-hero .ds-title { font-size:var(--fs-title) !important; overflow-wrap:anywhere !important; } .detail .crop-planting-row { container-type:normal !important; }'
          + ' .detail .crop-planting-wait { font-size:var(--fs-14) !important; overflow-wrap:anywhere !important; } .detail .crop-planting-head .ds-chip { font-size:var(--fs-meta) !important; }'
          + ' .detail [data-testid="detail-lastspray"] { font-size:1em !important; } .detail [data-testid="detail-lastspray"] small { font-size:var(--fs-14) !important; }';
        document.head.append(off);
        const free = read();
        off.remove();
        return [limited, free];
      });
      expect(limited.length).toBeGreaterThan(10);
      expect(limited, `${name}, ${size}, ${width} px`).toEqual(free);
    }
  });
});

// bekçi #1447: only the name of the last spraying stopped growing, so at large text it was drawn smaller than the dates under it.
for (const sun of [false, true]) {
  test(`on the last spraying card the ingredient name is never smaller than the dates under it${sun ? ', Daylight mode' : ''}`, async ({ page }) => {
    test.slow();
    await open(page, 'el', 'demo-season-load');
    await page.addStyleTag({ content: zoomable });
    if (sun) await page.evaluate(() => { document.documentElement.dataset.sun = ''; });
    let cards = 0;
    await eachCrop(page, async (name) => {
      const card = page.getByTestId('crop-detail').getByTestId('detail-lastspray');
      if ((await card.count()) === 0) return;
      cards++;
      for (const width of [320, 360, 390, 440]) {
        await page.setViewportSize({ width, height: 667 });
        let normal = 0;
        for (const zoom of ['100%', '112.5%', '125%', '150%', '175%', '200%']) {
          await page.evaluate((z) => document.documentElement.style.setProperty('--zoom', z), zoom);
          // this build and main (the rules of the card switched off): the size of the name and of every line under it
          const [here, main] = await card.evaluate((el) => {
            const read = () => [el, ...el.querySelectorAll('small')].map((x) => parseFloat(getComputedStyle(x).fontSize));
            const here = read();
            const off = document.createElement('style');
            off.textContent = '.detail [data-testid="detail-lastspray"] { font-size:1em !important; } .detail [data-testid="detail-lastspray"] small { font-size:var(--fs-14) !important; }';
            document.head.append(off);
            const main = read();
            off.remove();
            return [here, main];
          });
          const at = `${name}, ${zoom}, ${width} px`;
          expect(here.length, at).toBeGreaterThan(2);
          const [title, ...dates] = here as [number, ...number[]];
          for (const [i, date] of dates.entries()) {
            expect.soft(date, `${at}: a date is larger than the name`).toBeLessThanOrEqual(title);
            expect.soft(date, `${at}: a date is larger than on main`).toBeLessThanOrEqual(main[i + 1]!);
          }
          if (zoom === '100%') normal = dates[0]!;
          else expect.soft(dates[0]!, `${at}: large text made a date smaller than normal`).toBeGreaterThanOrEqual(normal);
          if (zoom === '100%' || zoom === '112.5%') expect.soft(here, `${at}: as on main`).toEqual(main);
        }
      }
    });
    expect(cards, 'crops with a last spraying').toBeGreaterThan(1);
  });
}
