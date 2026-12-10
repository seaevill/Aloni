import { expect, test, type Page } from '@playwright/test';
import { athensDateTime, DAY_MS, TEST_NOW } from '../helpers/clock';
import { fixClock } from './helpers/clock';
import { iphone } from './helpers/iphone';
import { openOrders } from './helpers/tabs';

// hata-150: right after the Κλούβες file was read, the dispatch card (with «Αύριο») was drawn first and ~11-72 ms later the loads board above it arrived from the same import and pushed it down by ~297 px (the bekçi measured 40 of 40 runs).
// A press on «Αύριο» that was in flight then went down on the button and came up on the box that slid under the finger (q-2t, q-2y). This test does NOT wait for the layout: the wait is exactly what the app must not need.
// The rule, from the frame the import changes the tab on: a button that is drawn NEW stays where it was first drawn; a button that was already there moves at most once (the block is added in one go), never in stages.
test.use({ serviceWorkers: 'block' });

const tomorrow = athensDateTime(Date.parse(TEST_NOW) + DAY_MS).slice(0, 10);
const data = { 'klv.db.cfg': { products: [{ id: 'sp', name: 'Σπανάκι' }, { id: 'ro', name: 'Ρόκα' }], clients: [{ id: 'c1', name: 'Λαϊκή Νίκαιας' }, { id: 'c2', name: 'Μανάβικο Νίκος' }] },
  [`klv.db.day.${tomorrow}`]: { orders: { c1: { sp: 6, ro: 4.5 }, c2: { sp: 3 } } } };
const WINDOW_MS = 2500;
const TOLERANCE_PX = 1;   // sub-pixel rounding of getBoundingClientRect, nothing more

interface Frame { t: number; tops: Record<string, number> }

/** Every frame from just before the file is chosen: the top (page coordinates) of the FIRST button of each test id on the tab, only while it can be pressed (it has a box, is not `visibility: hidden`, and no ancestor is `inert`). */
async function record(page: Page, act: () => Promise<void>): Promise<Frame[]> {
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
  await page.waitForTimeout(100);   // a few frames before the action
  await act();
  await page.waitForTimeout(WINDOW_MS + 300);
  return page.evaluate(() => (window as unknown as { __frames: Frame[] }).__frames);
}
const importFile = (page: Page): Promise<void> => page.getByTestId('orders-file').setInputFiles({ name: 'k.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify({ app: 'klouves', at: TEST_NOW, data })) });
const framesAfterImport = (page: Page): Promise<Frame[]> => record(page, () => importFile(page));

test('after the Κλούβες file is read, no button on Παραγγελίες slides under the finger (no settleLayout)', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 }); await fixClock(page); await iphone(page);
  await openOrders(page);
  await expect(page.getByTestId('orders-file')).toBeAttached();
  await page.waitForTimeout(1800);   // the tab itself has settled (that is hata-146's business, not this test's)
  const log = await framesAfterImport(page);
  const settled = log[log.length - 1]!.tops;
  for (const id of ['dispatch-tomorrow', 'dispatch-today', 'tomorrow-open', 'open-customers']) expect(settled[id], `${id} is on the settled tab (the import really arrived)`).toBeGreaterThan(0);
  const before = log[0]!.tops;
  expect(before['dispatch-tomorrow'], 'the dispatch is not there before the file (the test is not vacuous)').toBeUndefined();
  const problems: string[] = [];
  for (const id of Object.keys(settled)) {
    const drawn = log.filter((f) => id in f.tops).map((f) => f.tops[id]!);
    const steps = drawn.filter((y, i) => i === 0 || Math.abs(y - drawn[i - 1]!) > TOLERANCE_PX).length - 1;   // how many times it jumped
    if (id in before ? steps > 1 : steps > 0) problems.push(`${id}: ${id in before ? 'was there' : 'drawn new'} at ${drawn[0]} px, jumped ${steps} time(s), settles at ${settled[id]} px (path ${[...new Set(drawn)].join(' → ')})`);
  }
  expect(problems, 'a button that can be pressed slid after it was drawn').toEqual([]);
});

// Back to the tab after the import (hata-110's cache hands the screen the last read at once): everything on it is drawn new, and nothing that can be pressed may move after it was first drawn.
test('back on Παραγγελίες after the import (Σήμερα in between): no button slides after it was drawn (no settleLayout)', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 }); await fixClock(page); await iphone(page);
  await openOrders(page);
  await expect(page.getByTestId('orders-file')).toBeAttached();
  await page.waitForTimeout(1800);
  await importFile(page);
  await expect(page.getByTestId('dispatch-tomorrow')).toBeVisible();
  await page.waitForTimeout(1500);
  await page.locator('nav.tabs [data-tab="today"]').click();
  await expect(page.getByTestId('orders-tab')).toHaveCount(0);
  await page.waitForTimeout(1500);
  const log = await record(page, () => openOrders(page));
  const settled = log[log.length - 1]!.tops;
  for (const id of ['dispatch-tomorrow', 'dispatch-today', 'tomorrow-open', 'open-customers']) expect(settled[id], `${id} is on the settled tab`).toBeGreaterThan(0);
  const problems: string[] = [];
  for (const id of Object.keys(settled)) {
    const drawn = log.filter((f) => id in f.tops).map((f) => f.tops[id]!);
    const steps = drawn.filter((y, i) => i === 0 || Math.abs(y - drawn[i - 1]!) > TOLERANCE_PX).length - 1;
    if (steps > 0) problems.push(`${id}: drawn new at ${drawn[0]} px, jumped ${steps} time(s), settles at ${settled[id]} px (path ${[...new Set(drawn)].join(' → ')})`);
  }
  expect(problems, 'a button that can be pressed slid after it was drawn').toEqual([]);
});
