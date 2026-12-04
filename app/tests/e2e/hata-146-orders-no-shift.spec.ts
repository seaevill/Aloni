import { expect, test, type Page } from '@playwright/test';
import { fixClock } from './helpers/clock';
import { iphone } from './helpers/iphone';
import { openOrders, openSettings } from './helpers/tabs';
import { loadDemoAndSettle } from './helpers/demo';

// hata-146: when Παραγγελίες opened, the Πελάτες row was first drawn at 227 px and then pushed to ~2800 px within ~110 ms as the loads board, the dispatch, the store and the crates tile arrived from the phone's database
// (q-2t, #1113: a press landed on Πελάτες, the release on `today-cut7-big` that had slid under the finger, the click went to their common ancestor and the wrong sheet opened). Navigation only, nothing written.
// The rule: a button that can be PRESSED on the tab stays where it is. This test does NOT wait for the layout (no settleLayout): the wait is exactly what the app must not need.
test.use({ serviceWorkers: 'block' });

/** Season Demo at 375 px (Chromium locally): before the fix a button moved by 1125 to 2581 px; after it, in 60 of 60 runs, none moved by more than 1 px (a late 38 px line, the «tomorrow» sentence of the store block, showed up in 1 run of 40 until its read was counted too). 1 px is the sub-pixel rounding of getBoundingClientRect, nothing more. */
const TOLERANCE_PX = 1;
const WINDOW_MS = 2500;

interface Frame { t: number; tops: Record<string, number> }

/** Every frame from the tap on the tab: the top (page coordinates) of the FIRST button of each test id on the tab, only while it can be pressed (it has a box, is not `visibility: hidden`, and no ancestor is `inert`). */
async function frames(page: Page): Promise<Frame[]> {
  await page.evaluate((ms) => {
    const log: Frame[] = []; (window as unknown as { __frames: Frame[] }).__frames = log; const t0 = performance.now();
    const tick = (): void => {
      const tops: Record<string, number> = {};
      for (const el of document.querySelectorAll<HTMLElement>('[data-testid="orders-tab"] button[data-testid], [data-testid="orders-tab"] summary')) {
        const id = el.dataset.testid ?? el.tagName; if (id in tops) continue;
        const r = el.getBoundingClientRect();
        if (r.height > 0 && getComputedStyle(el).visibility !== 'hidden' && el.closest('[inert]') === null) tops[id] = Math.round(r.top + window.scrollY);
      }
      log.push({ t: Math.round(performance.now() - t0), tops });
      if (performance.now() - t0 < ms) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }, WINDOW_MS);
  await openOrders(page);
  await page.waitForTimeout(WINDOW_MS + 300);
  return page.evaluate(() => (window as unknown as { __frames: Frame[] }).__frames);
}

test('the buttons of Παραγγελίες stay where they were first drawn while the data arrives (no settleLayout)', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 }); await fixClock(page); await iphone(page); await openSettings(page);
  await loadDemoAndSettle(page, 'demo-season-load');
  const log = await frames(page);
  const ids = [...new Set(log.flatMap((f) => Object.keys(f.tops)))];
  const settled = log[log.length - 1]!.tops;
  for (const id of ['open-customers', 'today-cut7-big', 'store-row', 'dispatch-today', 'tomorrow-open']) expect(settled[id], `${id} is on the settled tab (the data really arrived)`).toBeGreaterThan(0);
  expect(settled['open-customers']!, 'the data blocks are above Πελάτες when settled (the test is not vacuous)').toBeGreaterThan(1500);
  const moved: string[] = [];
  for (const id of ids) {
    const drawn = log.filter((f) => id in f.tops);
    const worst = Math.max(...drawn.map((f) => Math.abs(f.tops[id]! - settled[id]!)));
    if (id in settled && worst > TOLERANCE_PX) moved.push(`${id}: first drawn at ${drawn[0]!.tops[id]} px, settles at ${settled[id]} px (${worst} px away)`);
    if (!(id in settled)) moved.push(`${id}: drawn but gone when settled`);
  }
  expect(moved, 'a button that can be pressed moved under the finger').toEqual([]);
});
