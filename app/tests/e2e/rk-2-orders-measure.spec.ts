import { mkdirSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';
import { iphone } from './helpers/iphone';
import { goTab, openSettings } from './helpers/tabs';
import { fixClock } from './helpers/clock';
import { loadDemoAndSettle } from './helpers/demo';
import { Count } from './helpers/tap-count';

// rk-2: the measuring spec of the Παραγγελίες redesign. Same data every run (full-season Demo, fixed clock 12:30 Athens, 375×812): it measures the page height, where the things a farmer comes for
// sit on the page (from the top of the page, px), how many of the day's clients are inside the first screen, and the cost of «a client wants 3 crates of spinach tomorrow» (taps, scrolled px).
// RK2_PRINT=1 prints the numbers; RK2_SHOTS=<dir> also writes the first-screen and full-page pictures (`rk-2-orders-<width>-<before|after>.png`, RK2_PHASE picks the suffix).
// The assertions are the limits the redesign sets for itself (looser than what was measured, because Chromium and WebKit lay text out differently): the numbers can only fall.
const PRINT = process.env.RK2_PRINT === '1';
const SHOTS = process.env.RK2_SHOTS;
const PHASE = process.env.RK2_PHASE ?? 'after';
const NOON = '2026-11-20T10:30:00Z';     // 12:30 in Athens: the loads board is for tomorrow
const tid = (page: Page, id: string) => page.getByTestId(id);

async function ownerAtOrders(page: Page): Promise<void> {
  await fixClock(page, NOON);
  await iphone(page);
  await openSettings(page);
  await loadDemoAndSettle(page, 'demo-season-load');
  await goTab(page, 'today');
  await expect(tid(page, 'cut-today')).toBeVisible();
  await page.locator('nav.tabs [data-tab="orders"]').click();
  await tid(page, 'orders-tab').waitFor();
  await expect(tid(page, 'dispatch-client').first()).toBeVisible();
}

/** Waits until the page stops growing (the tab is drawn short and grows in stages), then reads every number from the top of the page. */
async function measure(page: Page): Promise<Record<string, number>> {
  let last = -1; let still = 0;
  await expect.poll(async () => { const h = await page.evaluate(() => document.documentElement.scrollHeight); still = h === last ? still + 1 : 0; last = h; return still; }, { intervals: [150] }).toBeGreaterThanOrEqual(4);   // the same height four reads in a row
  return page.evaluate(() => {
    window.scrollTo(0, 0);
    const top = (id: string): number | undefined => { const el = [...document.querySelectorAll(`[data-testid="${id}"]`)].find((e) => e.checkVisibility()); return el ? Math.round(el.getBoundingClientRect().top + window.scrollY) : undefined; };
    const bar = document.querySelector('nav.tabs')?.getBoundingClientRect().top ?? innerHeight;
    const inFold = (id: string): number => [...document.querySelectorAll(`[data-testid="${id}"]`)].filter((e) => { if (!e.checkVisibility()) return false; const r = e.getBoundingClientRect(); return r.top >= 0 && r.bottom <= bar; }).length;
    const out: Record<string, number | undefined> = {
      height: document.documentElement.scrollHeight,
      'top.dispatch-client': top('dispatch-client'), 'top.tomorrow-row': top('tomorrow-row'), 'top.open-customers': top('open-customers'), 'top.store-stock': top('store-stock'),
      'top.today-numbers': top('today-numbers'), 'top.orders-file': top('orders-file') ?? top('orders-import'), 'top.fourweeks': top('fourweeks'), 'top.orders-map': top('orders-map'),
      'fold.clients': inFold('dispatch-client'), 'fold.crop-rows': inFold('tomorrow-row'), 'bar.top': Math.round(bar),
    };
    return Object.fromEntries(Object.entries(out).filter(([, v]) => v !== undefined)) as Record<string, number>;
  });
}

test.describe('rk-2 Παραγγελίες measure', () => {
  test.use({ viewport: { width: 375, height: 812 } });

  test('default view: height and where the things sit', async ({ page }) => {
    await ownerAtOrders(page);
    const m = await measure(page);
    if (PRINT) console.log(`RK2 view ${JSON.stringify(m)}`);
    if (SHOTS) {
      mkdirSync(SHOTS, { recursive: true });
      for (const w of [320, 375, 390, 430]) {
        await page.setViewportSize({ width: w, height: 812 });
        await measure(page);
        await page.screenshot({ path: `${SHOTS}/rk-2-orders-${w}-${PHASE}-fold.png` });
        await page.screenshot({ path: `${SHOTS}/rk-2-orders-${w}-${PHASE}.png`, fullPage: true });
      }
    }
    // the limits the redesign sets for itself: Chromium measured ~1860, WebKit gets the margin. The target in Bora's brief is 1300; the texts that would get it there are proposals (see the PR), not code yet
    expect(m['height'], 'the default view stays short').toBeLessThanOrEqual(2000);
    expect(m['fold.clients'], 'who takes how much is on the first screen').toBeGreaterThanOrEqual(1);
  });

  test('task: a client wants 3 crates of spinach tomorrow', async ({ page }) => {
    await ownerAtOrders(page);
    await measure(page);
    const c = new Count(page);
    await c.tap(tid(page, 'open-customers'));
    await c.tap(tid(page, 'customer').filter({ hasText: 'Πελάτης Α' }), true);
    await c.tap(tid(page, 'order-crop-spinach'), true);
    await c.type(tid(page, 'order-crates'), '3');
    await c.tap(tid(page, 'order-save'));
    await expect(tid(page, 'order-saved')).toBeVisible();
    const cost = await c.cost();
    if (PRINT) console.log(`RK2 task ${JSON.stringify(cost)}`);
    expect(cost.taps).toBeLessThanOrEqual(5);
    expect(cost.scrollPx, 'the whole task needs no more than one small scroll').toBeLessThanOrEqual(150);
  });
});
