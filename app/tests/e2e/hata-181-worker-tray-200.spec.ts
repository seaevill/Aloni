import { expect, test, type Page } from '@playwright/test';
import { loadDemoAndSettle } from './helpers/demo';
import { iphone } from './helpers/iphone';
import { goTab, openSettings, openWorkerView } from './helpers/tabs';

// hata-181 (worker screen): at 200 % text the two bottom buttons shared one row whatever their words needed, so «Παρατήρηση» / «खेत में क्या देखा» ran off the phone and the page slid sideways (up to 84 px).
async function worker(page: Page, lang: string, zoom: number): Promise<void> {
  await page.setViewportSize({ width: 375, height: 667 });
  await page.addInitScript((l) => localStorage.setItem('lang', l), lang);
  await iphone(page);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  if (zoom !== 100) await page.addStyleTag({ content: `html { font-size: ${zoom}%; } html[data-sun] { font-size: ${zoom * 1.125}%; }` });
  await openSettings(page); await loadDemoAndSettle(page, 'demo-season-load');
  await goTab(page, 'more'); await openWorkerView(page);
  await expect(page.getByTestId('worker-actions').locator('button')).toHaveCount(2);
}
const setSun = (page: Page) => page.evaluate(() => { document.documentElement.dataset.sun = ''; });
const tray = (page: Page) => page.getByTestId('worker-actions').evaluate((bar) => ({
  page: document.documentElement.scrollWidth - innerWidth,
  buttons: [...bar.querySelectorAll('button')].map((b) => {
    const r = b.getBoundingClientRect();
    const node = b.querySelector('span')!.firstChild as Text;
    const split: string[] = [];
    let right = 0;
    for (const m of node.data.matchAll(/\S+/g)) {
      const range = document.createRange();
      range.setStart(node, m.index); range.setEnd(node, m.index + m[0].length);
      const rects = [...range.getClientRects()];
      right = Math.max(right, ...rects.map((x) => x.right));
      if (new Set(rects.map((x) => Math.round(x.top))).size > 1) split.push(m[0]);
    }
    return { left: r.left, right: r.right, top: Math.round(r.top), width: r.width, height: r.height, over: b.scrollWidth - b.clientWidth, wordsPast: right - r.right, split };
  }),
}));

for (const lang of ['el', 'tr', 'en', 'hi']) for (const sun of [false, true]) {
  const name = `${lang}, worker screen${sun ? ', Daylight mode' : ''}`;

  test(`${name}, 200 % text: the two bottom buttons stay on the phone and break no word`, async ({ page }) => {
    await worker(page, lang, 200);
    if (sun) await setSun(page);
    for (const width of [320, 340, 359, 360, 375, 390, 430, 440]) {
      await page.setViewportSize({ width, height: 667 });
      const m = await tray(page);
      expect.soft(m.page, `${width}: sideways`).toBeLessThanOrEqual(0);
      for (const [i, b] of m.buttons.entries()) {
        expect.soft(b.left, `${width}: button ${i} left`).toBeGreaterThanOrEqual(0);
        expect.soft(b.right, `${width}: button ${i} right`).toBeLessThanOrEqual(width);
        expect.soft(b.over, `${width}: button ${i} overflow`).toBeLessThanOrEqual(0);
        expect.soft(b.wordsPast, `${width}: button ${i} words past its edge`).toBeLessThanOrEqual(0.5);
        expect.soft(b.split, `${width}: button ${i} split words`).toEqual([]);
        expect.soft(b.height, `${width}: button ${i} height`).toBeGreaterThanOrEqual(72);
      }
    }
  });

  test(`${name}, normal text: the two bottom buttons stay side by side, equal`, async ({ page }) => {
    await worker(page, lang, 100);
    if (sun) await setSun(page);
    for (const width of [320, 375, 430]) {
      await page.setViewportSize({ width, height: 667 });
      const [a, b] = (await tray(page)).buttons;
      expect.soft(b!.top, `${width}: same row`).toBe(a!.top);
      expect.soft(Math.abs(a!.width - b!.width), `${width}: equal widths`).toBeLessThanOrEqual(1);
    }
  });
}

// The taller tray must not slide under the floating «ready offline» note (hata-33's rule, at large text).
for (const lang of ['el', 'hi']) for (const sun of [false, true]) for (const zoom of [150, 200]) {
  test(`${lang}${sun ? ', Daylight mode' : ''}, ${zoom} % text: the «ready offline» note covers no bottom button`, async ({ page }) => {
    await worker(page, lang, zoom);
    if (sun) await setSun(page);
    for (const width of [320, 375, 430]) {
      await page.setViewportSize({ width, height: 667 });
      await page.evaluate(() => (window as unknown as { __aloniTest?: { offlineReady(): void } }).__aloniTest?.offlineReady());
      const note = page.getByTestId('offline-ready');
      await expect(note).toBeVisible();
      const noteBottom = (await note.boundingBox())!.y + (await note.boundingBox())!.height;
      for (const [i, b] of (await tray(page)).buttons.entries()) expect.soft(noteBottom, `${width}: note over button ${i}`).toBeLessThanOrEqual(b.top + 0.5);
      await page.evaluate(() => document.dispatchEvent(new MouseEvent('click')));
      await expect(note).toHaveCount(0);
    }
  });
}
