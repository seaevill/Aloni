import { expect, test, type Page } from '@playwright/test';
import { loadDemoAndSettle } from './helpers/demo';
import { iphone } from './helpers/iphone';
import { openSettings } from './helpers/tabs';

// hata-181f (2): at 200 % text «Ρυθμίσεις και σύνδεση» broke long words in the middle: the screen and farm buttons, the names of the notification rules, the word of their state, long words of notes and buttons.
const WIDTHS = [320, 340, 360, 375, 390, 430, 440];

async function open(page: Page, lang: string, demo: boolean) {
  await page.setViewportSize({ width: 375, height: 667 });
  await page.addInitScript((l) => localStorage.setItem('lang', l), lang);
  await iphone(page);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await openSettings(page);
  if (demo) { await loadDemoAndSettle(page, 'demo-season-load'); await openSettings(page); }
  // wait for the blocks that are read from the phone, or the test checks an empty screen
  await expect(page.getByTestId('soon-days')).toBeVisible();
  await expect(page.locator('.rule-name').first()).toBeVisible();
  await page.locator('.more-v2 details').evaluateAll((all) => all.forEach((d) => { (d as HTMLDetailsElement).open = true; }));
}

/** Words of the settings screen drawn on two lines, and words that pass an edge of their button or card. A word with its own hyphen or slash may wrap there. */
const broken = (page: Page) => page.locator('.more-v2').evaluate((screen) => {
  const out: string[] = [];
  const walker = document.createTreeWalker(screen, NodeFilter.SHOW_TEXT);
  let words = 0;
  for (let node = walker.nextNode() as Text | null; node; node = walker.nextNode() as Text | null) {
    const el = node.parentElement!;
    if (getComputedStyle(el).visibility === 'hidden') continue;   // the small bar title, hidden until the page is scrolled
    const holder = el.closest('button, .ds-card') ?? screen;
    const b = holder.getBoundingClientRect();
    for (const m of node.data.matchAll(/\S+/g)) {
      const range = document.createRange();
      range.setStart(node, m.index); range.setEnd(node, m.index + m[0].length);
      const rects = [...range.getClientRects()].filter((r) => r.width > 0);
      if (rects.length) words++;
      if (new Set(rects.map((r) => Math.round(r.top))).size > 1 && !/[-/]/.test(m[0])) out.push(`split «${m[0]}»`);
      if (rects.some((r) => r.right > b.right + 0.5 || r.left < b.left - 0.5)) out.push(`outside «${m[0]}»`);
    }
  }
  if (words < 50) out.push(`only ${words} words seen`);
  if (document.documentElement.scrollWidth > innerWidth) out.push('the page slides sideways');
  return [...new Set(out)];
});

for (const lang of ['el', 'tr', 'en']) for (const demo of [false, true]) for (const sun of [false, true]) {
  test(`${lang}, ${demo ? 'season Demo' : 'no Demo'}${sun ? ', Daylight mode' : ''}: no word of the settings screen is cut at large text`, async ({ page }) => {
    test.slow();
    await open(page, lang, demo);
    await page.addStyleTag({ content: 'html { font-size: var(--zoom); } html[data-sun] { font-size: calc(var(--zoom) * 1.125); }' });
    if (sun) await page.evaluate(() => { document.documentElement.dataset.sun = ''; });
    for (const zoom of ['150%', '200%']) {
      await page.evaluate((z) => document.documentElement.style.setProperty('--zoom', z), zoom);
      for (const width of WIDTHS) {
        await page.setViewportSize({ width, height: 667 });
        expect.soft(await broken(page), `${zoom}, ${width} px`).toEqual([]);
      }
    }
  });
}

test('at normal text size no word is cut, and where no rule name needed the room nothing moves or changes size', async ({ page }) => {
  await open(page, 'el', true);
  // from 360 px (390 px in Daylight mode) no rule name was split before; below that a name moves its state under itself instead of being split
  for (const [size, widths] of [['100%', [320, 340, 360, 375, 390, 440]], ['112.5%', [320, 340, 360, 375, 390, 440]]] as const) for (const width of widths) {
    await page.evaluate((z) => { document.documentElement.style.fontSize = z; }, size);
    await page.setViewportSize({ width, height: 667 });
    expect(await broken(page), `${size}, ${width} px`).toEqual([]);
    if (width < (size === '100%' ? 360 : 390)) continue;
    // the screen with and without the limits of hata-181f (2): the same, so the limits do nothing here
    const [limited, free] = await page.locator('.more-v2').evaluate((screen) => {
      const read = () => [...screen.querySelectorAll('*')].map((el) => {
        const r = el.getBoundingClientRect();
        return `${el.tagName} ${getComputedStyle(el).fontSize} ${[r.x, r.y, r.width, r.height].map(Math.round).join(' ')}`;
      });
      const limited = read();
      const off = document.createElement('style');
      off.textContent = '.more-v2 .ds-card { container-type:normal !important; } .more-v2 .ds-appbar-strip + h1 { font-size:var(--t-title) !important; } .more-v2 .ds-card .btn { font-size:var(--fs-row) !important; }'
        + ' .more-v2 .rule-row { flex-wrap:nowrap !important; } .more-v2 .rule-name { min-width:0 !important; overflow-wrap:anywhere !important; font-size:var(--fs-body) !important; }'
        + ' .more-v2 .ds-card :is(p:not(.ds-muted), label.field, li, strong, summary) { font-size:1em !important; } .more-v2 .ds-card p.ds-muted { font-size:var(--fs-body) !important; }';
      document.head.append(off);
      const free = read();
      off.remove();
      return [limited, free];
    });
    expect(limited.length).toBeGreaterThan(50);
    expect(limited, `${size}, ${width} px`).toEqual(free);
  }
});
