import { mkdirSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';
import { iphone } from './helpers/iphone';
import { goTab, openSettings, openWorkerView } from './helpers/tabs';
import { fixClock } from './helpers/clock';
import { loadDemoAndSettle } from './helpers/demo';
import { pickWorkerLang } from './helpers/worker-lang';

// rk-3 (Bora, 2026-12-13, PRODUCT RECOVERY MODE): the worker screen in Hindi. Measured on main at 375 px: the yellow «translation under review» band was four lines (~190 px), so the first job's «Έγινε» sat at 751 px,
// under the bottom buttons (they start at ~727 px). Greek was fine (first job 395 px) and is held here too. The text of the band is the same (the Hindi line and the Greek line, both); it is one plain strip now.
// RK_PHASE=before|after also writes the first-screen pictures to docs/design/v2/shots/. The same season Demo and the plain Demo (its first job is locked) at the same fixed clock, at 320 / 375 / 390 / 430 px.
test.describe.configure({ retries: 0 });
test.use({ serviceWorkers: 'block' });
const WIDTHS = [320, 375, 390, 430];
const PHASE = process.env.RK_PHASE;
const SHOTS = new URL('../../../docs/design/v2/shots/', import.meta.url).pathname;
const NOW = '2026-11-16T05:30:00Z';

async function worker(page: Page, width: number, demo: 'season' | 'plain', lang: 'el' | 'hi'): Promise<void> {
  await page.setViewportSize({ width, height: 812 });
  await fixClock(page, NOW);
  await iphone(page);
  if (demo === 'season') { await openSettings(page); await loadDemoAndSettle(page, 'demo-season-load'); } else await page.getByTestId('empty-state').locator('button').nth(1).click();
  await expect(page.getByTestId('demo-banner')).toBeVisible();
  await goTab(page, 'more');
  await openWorkerView(page);
  await expect(page.getByTestId('worker-job').first()).toBeAttached();
  const ack = page.getByTestId('worker-data-ack');
  await ack.click();
  await expect(ack).toHaveCount(0);
  if (lang === 'hi') { await pickWorkerLang(page, 'हिन्दी'); await expect(page.getByTestId('hi-review')).toBeVisible(); }
  if (lang === 'hi') await page.evaluate(async () => { await document.fonts.load('18px "Noto Sans Devanagari"', 'आ'); await document.fonts.ready; });   // the Hindi font changes every height: measure after it is there
  await page.evaluate(() => window.scrollTo(0, 0));
  await expect(page.getByTestId('worker-job').first()).toBeVisible();
}
const measure = (page: Page) => page.evaluate(() => {
  const r = (e: Element | null) => (e ? e.getBoundingClientRect() : null);
  const trayTop = Math.round(r(document.querySelector('[data-testid="worker-actions"]'))!.top);
  const band = r(document.querySelector('[data-testid="hi-review"]'));
  const lineH = (e: Element) => parseFloat(getComputedStyle(e).lineHeight);
  const strip = document.querySelector<HTMLElement>('[data-testid="demo-banner"]'); const head = r(document.querySelector('.worker-head')); const rei = r(document.querySelector('[data-testid="worker-rei"]'));
  const practice = Math.round((strip?.offsetHeight ?? 0) + (head && rei ? rei.top - head.bottom : 0));   // the Demo strip and the «Εργάτης» chooser: a signed-in worker has neither
  return {
    practice, height: Math.max(document.documentElement.scrollHeight, document.body.scrollHeight), trayTop, band: band ? Math.round(band.height) : 0,
    bandLines: band ? Math.round((band.height - 2 * parseFloat(getComputedStyle(document.querySelector('[data-testid="hi-review"]')!).paddingTop)) / lineH(document.querySelector('[data-testid="hi-review"]')!)) : 0,
    jobs: [...document.querySelectorAll('[data-testid="worker-job"]')].slice(0, 3).map((j) => {
      const lock = r(j.querySelector('[data-testid="worker-lock"]')); const done = r(j.querySelector('[data-testid="job-done"]'))!; const card = r(j)!;
      return { top: Math.round(card.top + scrollY), locked: lock !== null, lockH: lock ? Math.round(lock.height) : 0, lockTop: lock ? Math.round(lock.top) : null, doneTop: Math.round(done.top), doneBottom: Math.round(done.bottom), doneH: Math.round(done.height) };
    }),
  };
});
const shot = async (page: Page, name: string): Promise<void> => {
  if (!PHASE) return;
  mkdirSync(SHOTS, { recursive: true });
  await page.screenshot({ path: `${SHOTS}${name}-${PHASE}.png` });
};

// ceilings for the Hindi Demo page, measured after the change (a ratchet: they only go down)
const CEIL: Record<number, number> = { 320: 814, 375: 790, 390: 790, 430: 743 };   // main: 847 / 823 / 801 / 753

for (const width of WIDTHS) {
  for (const demo of ['season', 'plain'] as const) {
    for (const lang of ['el', 'hi'] as const) {
      test(`worker ${lang} ${demo} Demo ${width} px: the review band is a plain strip, «Έγινε» keeps its place and its 72 px`, async ({ page }) => {
        await worker(page, width, demo, lang);
        const m = await measure(page);
        console.log(`RK3 ${demo} ${lang} ${width} ${JSON.stringify(m)}`);
        await shot(page, `rk-3-worker-${demo}-${lang}-${width}`);
        const first = m.jobs[0]!;
        expect(first.doneH, 'the button keeps its 72 px').toBeGreaterThanOrEqual(72);
        if (first.locked) expect(first.lockTop!, 'the red reason stays above the button').toBeLessThan(first.doneTop);
        if (lang === 'el' && width >= 375) expect(first.doneBottom, 'Greek: «Έγινε» of the first job is above the bottom buttons (held, not changed)').toBeLessThanOrEqual(m.trayTop);
        if (lang === 'hi') {
          expect(m.band, `the review band is ${m.band} px`).toBeLessThanOrEqual(80);
          expect(m.bandLines, 'the review band is at most three lines (one paragraph)').toBeLessThanOrEqual(3);
          if (demo === 'season') expect(first.doneBottom, `Hindi Demo: «Έγινε» ends at ${first.doneBottom}`).toBeLessThanOrEqual(CEIL[width]!);
          if (demo === 'season' && width >= 375) expect(first.doneBottom - m.practice, 'a signed-in worker (no Demo strip, no chooser) sees «Έγινε» above the bottom buttons').toBeLessThanOrEqual(m.trayTop);
        }
      });
    }
  }
}
