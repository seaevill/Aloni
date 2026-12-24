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

// bekçi RED 1: the sticky save/confirm buttons and the room left at the page end have to follow the REAL heights of the tray and the note, not the one-row numbers.
type Box = { l: number; t: number; r: number; b: number };
// the button's foot against the top of the tray, and whether a finger on the button's middle reaches it
const stuck = (page: Page, id: string) => page.getByTestId(id).evaluate((btn) => {
  const r = btn.getBoundingClientRect();
  const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
  return { over: r.bottom - document.querySelector('[data-testid="worker-actions"]')!.getBoundingClientRect().top, position: getComputedStyle(btn).position, reached: hit !== null && btn.contains(hit) };
});
const clearOfTray = async (page: Page, id: string, at: string) => {
  await expect.soft.poll(async () => (await stuck(page, id)).over, { message: `${at}: ${id} under the tray`, timeout: 2000 }).toBeLessThanOrEqual(0.5);
  const m = await stuck(page, id);
  expect.soft(m.position, `${at}: ${id}`).toBe('sticky');
  expect.soft(m.reached, `${at}: a finger reaches ${id}`).toBe(true);
};

for (const lang of ['el', 'hi', 'en']) for (const sun of [false, true]) for (const zoom of [150, 200]) {
  const name = `${lang}${sun ? ', Daylight mode' : ''}, ${zoom} % text`;

  test(`${name}: the sticky save and confirm buttons stand above the tray`, async ({ page }) => {
    await worker(page, lang, zoom);
    if (sun) await setSun(page);
    for (const [width, height] of [[320, 667], [375, 667], [430, 812]] as const) {
      const at = `${width}x${height}`;
      await page.setViewportSize({ width, height });
      await page.getByTestId('job-done').first().click();
      await clearOfTray(page, 'job-confirm', at);
      await page.getByTestId('job-back').click();
      await page.getByTestId('worker-tab-observe').click();
      await clearOfTray(page, 'observe-save', at);
      await page.getByTestId('worker-form-back').click();
      await page.getByTestId('worker-tab-harvest').click();
      await page.getByTestId('harvest-chip').first().click();
      await clearOfTray(page, 'harvest-save', at);
      await page.getByTestId('worker-form-back').click();
    }
  });

  test(`${name}: at the page end the «ready offline» note covers no button`, async ({ page }) => {
    await worker(page, lang, zoom);
    if (sun) await setSun(page);
    for (const width of [320, 375]) {
      await page.setViewportSize({ width, height: 667 });
      // a focused field must not be scrolled to under the tray
      await expect.soft.poll(() => page.evaluate(() => parseFloat(getComputedStyle(document.documentElement).scrollPaddingBottom) - document.querySelector('[data-testid="worker-actions"]')!.getBoundingClientRect().height), { message: `${width}: scroll padding`, timeout: 2000 }).toBeGreaterThanOrEqual(0);
      await page.evaluate(() => (window as unknown as { __aloniTest?: { offlineReady(): void } }).__aloniTest?.offlineReady());
      await expect(page.getByTestId('offline-ready')).toBeVisible();
      const covered = () => page.evaluate(() => {
        scrollTo(0, document.documentElement.scrollHeight);
        const box = (e: Element): Box => { const r = e.getBoundingClientRect(); return { l: r.left, t: r.top, r: r.right, b: r.bottom }; };
        const n = box(document.querySelector('[data-testid="offline-ready"]')!);
        return [...document.querySelectorAll('[data-testid="worker-app"] button')].filter((e) => {
          const b = box(e);
          return b.b > b.t && n.l < b.r - 0.5 && b.l < n.r - 0.5 && n.t < b.b - 0.5 && b.t < n.b - 0.5;
        }).map((e) => `${e.getAttribute('data-testid') ?? e.textContent} ${Math.round(box(e).b - n.t)}px`);
      });
      await expect.soft.poll(covered, { message: `${width}: under the note`, timeout: 2000 }).toEqual([]);
      await page.evaluate(() => document.dispatchEvent(new MouseEvent('click')));
      await expect(page.getByTestId('offline-ready')).toHaveCount(0);
    }
  });
}
