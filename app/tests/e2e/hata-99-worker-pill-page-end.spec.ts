import { expect, test, type Page } from '@playwright/test';
import { goTab } from './helpers/tabs';
import { pickWorkerLang } from './helpers/worker-lang';

// hata-99 (bekçi NIT on #989): at the very END of the worker screen (Demo farm) the floating «ready / offline» note sat on the bottom edge of the last button
// («Έξοδος» / «काम वाली स्क्रीन से बाहर जाएँ»), which hata-33 had only checked against the tray buttons. Every check is geometry (bounding boxes): scrolled to the very end,
// at 320 and 375 px, in Greek and Hindi, the note meets NO button of the worker screen: not the last one, not a tray button, not any other.
type Box = { l: number; t: number; r: number; b: number };
const meet = (a: Box, b: Box) => Math.min(a.r, b.r) - Math.max(a.l, b.l) > 0.5 && Math.min(a.b, b.b) - Math.max(a.t, b.t) > 0.5;

async function openWorker(page: Page, width: number, lang?: RegExp) {
  await page.setViewportSize({ width, height: 667 });
  await page.goto('/');
  await page.getByTestId('empty-state').locator('button').nth(1).click();     // the Demo farm
  await expect(page.getByTestId('today-counts')).toBeVisible();
  await goTab(page, 'more');
  await page.getByTestId('open-worker-view').click();
  await expect(page.getByTestId('worker-app')).toBeVisible();
  if (lang) await pickWorkerLang(page, lang);
  await expect(page.getByTestId('demo-banner')).toBeVisible();
  // q-2j: the notes box (TomorrowNotes) reads its own mode before it draws and arrives LAST, 8-50 ms after the job cards, under everything else: +224 px (Greek, 375 px) that the page grows AFTER the scroll to the end
  // (probe, Chromium: scrollHeight 2303 at the scroll call, 2527 a few ms later, `notes` / `note-text` the only thing added). The recurring-jobs section reads one setting and is drawn before the notes box's two reads end. Measure when the app says the box is drawn (q-2h).
  await expect(page.getByTestId('note-text')).toBeVisible();
}
const scrollEnd = (page: Page) => page.evaluate(() => new Promise<void>((done) => { window.scrollTo(0, 99999); requestAnimationFrame(() => requestAnimationFrame(() => done())); }));

for (const [name, lang] of [['Greek', undefined], ['Hindi', /हिन्दी/]] as const) {
  for (const width of [320, 375]) {
    test(`hata-99: at the very end of the worker screen the «ready offline» note covers no button, last one included (${name}, ${width} px)`, async ({ page }) => {
      await openWorker(page, width, lang);
      await page.evaluate(() => window.__aloniTest?.offlineReady());
      const note = page.getByTestId('offline-ready');
      await expect(note).toBeVisible();
      await scrollEnd(page);                     // the note is on screen first (the page may grow to make room for it), then the reader goes to the very end
      const m = await page.evaluate(() => {
        const box = (e: Element) => { const r = e.getBoundingClientRect(); return { l: r.left, t: r.top, r: r.right, b: r.bottom }; };
        const buttons = [...document.querySelectorAll('[data-testid=worker-app] button, [data-testid=worker-app] a, [data-testid=worker-app] input, [data-testid=worker-app] select')]
          .filter((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; })
          .map((e) => ({ ...box(e), id: e.getAttribute('data-testid') ?? e.tagName }));
        return { note: box(document.querySelector('[data-testid=offline-ready]')!), buttons, exit: document.querySelector('[data-testid=worker-exit]') ? box(document.querySelector('[data-testid=worker-exit]')!) : null, view: innerHeight, atEnd: Math.round(scrollY) >= document.documentElement.scrollHeight - innerHeight - 1 };
      });
      expect(m.atEnd, 'the page is scrolled to its very end').toBe(true);
      expect(m.exit, 'the Demo farm shows the exit button as the last one').not.toBeNull();
      expect(m.buttons.length).toBeGreaterThan(3);
      const hit = m.buttons.filter((b) => meet(m.note, b)).map((b) => `${b.id} ${Math.round(b.t)}–${Math.round(b.b)}`);
      expect(hit, `note ${Math.round(m.note.t)}–${Math.round(m.note.b)} covers`).toEqual([]);
      // still readable: whole inside the screen, not clipped
      expect(m.note.t).toBeGreaterThanOrEqual(0);
      expect(m.note.b).toBeLessThanOrEqual(m.view);
      expect(await note.evaluate((e) => e.scrollHeight <= e.clientHeight + 1 && e.scrollWidth <= e.clientWidth + 1), 'the note text is not clipped').toBe(true);
    });
  }
}
