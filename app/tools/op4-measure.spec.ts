import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { test, type Page } from '@playwright/test';
import { athensDateTime, DAY_MS, TEST_NOW } from '../tests/helpers/clock';
import { fixClock } from '../tests/e2e/helpers/clock';
import { iphone } from '../tests/e2e/helpers/iphone';
import { loadDemoAndSettle } from '../tests/e2e/helpers/demo';
import { openSettings } from '../tests/e2e/helpers/tabs';
import { closeSheetAndSettle } from '../tests/e2e/helpers/sheet';
import { Count } from '../tests/e2e/helpers/tap-count';
import { moves, recordFrames, type Frame } from '../tests/e2e/helpers/shift-probe';

// op-4/op-4b: measures the Παραγγελίες tab of ANY build (OP4_URL = a running `vite preview`), the same way for every variant: page height, every movement of a pressable element while the tab loads and after a Κλούβες import
// (one sample per animation frame, no settle wait), and what Bora's frequent jobs cost on it (taps, scrolled px, screens: the pe-3 counter). Writes OP4_OUT (json) and, with OP4_SHOTS=<dir>, one full-page PNG per width
// named op-4b-<OP4_LABEL>-<width>.png for a build without the section row, and op-4b-<section>-<width>.png (one per section) for a build with it. A report, not a test: it asserts nothing. Season Demo, fixed clock, Chromium or WebKit by the usual PW_BROWSER.
const URL = process.env.OP4_URL ?? 'http://localhost:7871';
const LABEL = process.env.OP4_LABEL ?? 'main';
const OUT = process.env.OP4_OUT ?? `op4-${LABEL}.json`;
const SHOTS = process.env.OP4_SHOTS ?? '';
const WIDTHS = process.env.OP4_PARTS === 'jobs' ? [] : [320, 375, 390, 430];   // OP4_PARTS=jobs: only the jobs
const NOON = '2026-11-20T10:30:00Z'; const MORNING = '2026-11-20T05:00:00Z';
const tomorrow = athensDateTime(Date.parse(TEST_NOW) + DAY_MS).slice(0, 10);
const data = { 'klv.db.cfg': { products: [{ id: 'sp', name: 'Σπανάκι' }, { id: 'ro', name: 'Ρόκα' }], clients: [{ id: 'c1', name: 'Λαϊκή Νίκαιας' }, { id: 'c2', name: 'Μανάβικο Νίκος' }] },
  [`klv.db.day.${tomorrow}`]: { orders: { c1: { sp: 6, ro: 4.5 }, c2: { sp: 3 } } } };
const importFile = (page: Page): Promise<void> => page.getByTestId('orders-file').setInputFiles({ name: 'k.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify({ app: 'klouves', at: TEST_NOW, data })) });

async function record(page: Page, act: () => Promise<void>, ms = 2500): Promise<{ frames: Frame[] }> { return { frames: await recordFrames(page, act, ms) }; }
/** Per pressable id: where it first appeared, where it settled, the biggest single jump, the sum of jumps, the time of the last jump (ms from the first sample). */
function summary(frames: Frame[]) {
  const all = moves(frames); const list = Object.entries(all).filter(([, m]) => m.jumps > 0);
  return { buttons: Object.keys(all).length, moved: list.map(([id, m]) => `${id} ${m.first}->${m.settled} (${m.jumps}x, max ${m.maxJump}px)`), movedCount: list.length, maxJumpPx: Math.max(0, ...list.map(([, m]) => m.maxJump)), lastMoveMs: Math.max(0, ...list.map(([, m]) => m.lastAt)), firstDrawMs: frames.find((f) => Object.keys(f.tops).length > 0)?.t ?? -1 };
}
const phone = async (browser: import('@playwright/test').Browser, width: number, instant = TEST_NOW) => {
  const context = await browser.newContext({ viewport: { width, height: 812 }, hasTouch: true, locale: 'el-GR', serviceWorkers: 'block', storageState: { cookies: [], origins: [{ origin: new globalThis.URL(URL).origin, localStorage: [{ name: 'onboarding_seen', value: '1' }] }] } });
  const page = await context.newPage(); page.setDefaultTimeout(15_000); await fixClock(page, instant); await page.goto(`${URL}/`); return { context, page };
};
const demo = async (page: Page) => { await openSettings(page); await loadDemoAndSettle(page, 'demo-season-load'); await page.waitForTimeout(500); };
/** Opens a section of a build that has the section row; a build without one shows everything already. */
const toSection = async (page: Page, name: string): Promise<void> => { const b = tid(page, `orders-nav-${name}`); if (await b.count()) { await b.click(); await page.waitForTimeout(400); } };
const tab = (page: Page) => page.locator('nav.tabs [data-tab="orders"]');
const tid = (page: Page, id: string) => page.getByTestId(id);
/** A variant with a section selector (op-4) needs one tap to reach a section; the others show everything. No-op when the build has none. */
const goSection = async (c: Count, page: Page, name: string): Promise<void> => { const b = tid(page, `orders-nav-${name}`); if (await b.count() && (await b.getAttribute('aria-pressed')) !== 'true') await c.tap(b); };

const JOBS: Record<string, { at?: string; run: (c: Count, page: Page) => Promise<void> }> = {
  // J1: see tomorrow's loads for one client
  J1_client_tomorrow: { run: async (c, page) => { await c.tap(tab(page)); await goSection(c, page, 'dispatch'); await c.tap(tid(page, 'dispatch-tomorrow'), true); await c.see(tid(page, 'dispatch-client').filter({ hasText: 'Πελάτης Α' }).first()); } },
  // J2: at 07:00 mark one load «Φορτώθηκε»
  J2_mark_loaded: { at: MORNING, run: async (c, page) => {
    await c.tap(tab(page)); await goSection(c, page, 'loads'); await c.tap(tid(page, 'tomorrow-open').filter({ hasText: 'Σπανάκι' }).first(), true);
    const btn = page.locator('.ds-sheet').last().getByTestId('tomorrow-loaded').first(); await c.tap(btn); await closeSheetAndSettle(page); c.taps += 1;
  } },
  // J3: add an order for a client (10 crates of spinach)
  J3_add_order: { run: async (c, page) => {
    await c.tap(tab(page)); await goSection(c, page, 'dispatch'); await c.tap(tid(page, 'open-customers')); await c.tap(tid(page, 'customer').filter({ hasText: 'Πελάτης Α' }).first(), true);
    await c.tap(tid(page, 'order-crop-spinach'), true); await c.type(tid(page, 'order-crates'), '10'); await c.tap(tid(page, 'order-save')); await tid(page, 'order-saved').waitFor();
  } },
  // J4: import the Κλούβες file (the tap that opens the file picker; the file itself is set by the driver)
  J4_import: { run: async (c, page) => { await c.tap(tab(page)); await goSection(c, page, 'klouves'); await c.see(page.locator('label', { has: tid(page, 'orders-file') })); c.taps += 1; await importFile(page); } },
  // J5: find one client in the customer list (the last one)
  J5_find_client: { run: async (c, page) => { await c.tap(tab(page)); await goSection(c, page, 'dispatch'); await c.tap(tid(page, 'open-customers')); await c.see(tid(page, 'customer').last()); } },
};

test('op4-measure', async ({ browser }) => {
  const result: Record<string, unknown> = { label: LABEL, url: URL, browser: test.info().project.use.browserName, widths: {} };
  for (const width of WIDTHS) {
    const r: Record<string, unknown> = {};
    // A: first open of the tab (Demo season), then B: a revisit, then C: the heights of the settled tab
    { const { context, page } = await phone(browser, width); await demo(page);
      const first = await record(page, () => tab(page).click()); r.firstOpen = { ...summary(first.frames) };
      r.heightSettled = await page.evaluate(() => document.documentElement.scrollHeight);
      r.headings = await page.evaluate(() => [...document.querySelectorAll('[data-testid="orders-tab"] h2')].filter((e) => e.checkVisibility()).map((e) => `${Math.round(e.getBoundingClientRect().top + scrollY)} ${e.textContent?.trim()}`));
      r.firstScreen = await page.evaluate(() => [...document.querySelectorAll('[data-testid="orders-tab"] button[data-testid], [data-testid="orders-tab"] summary')].filter((e) => { const b = e.getBoundingClientRect(); return b.height > 0 && b.top >= 0 && b.bottom <= innerHeight; }).map((e) => (e as HTMLElement).dataset.testid ?? e.tagName));
      const shot = async (name: string): Promise<void> => {
        mkdirSync(SHOTS, { recursive: true });
        await page.evaluate(() => { for (const el of document.querySelectorAll<HTMLElement>('body *')) { const p = getComputedStyle(el).position; if (p === 'fixed') el.style.position = 'static'; } });   // tab bar and «+» go to the end of the picture instead of floating mid-image; sticky stays (it is the design)
        await page.screenshot({ path: join(SHOTS, `op-4b-${name}-${width}.png`), fullPage: true });
      };
      // a build with the section row (op-4): the height of every section, and one picture of each; a build without it is one picture of the whole page
      const names = await page.evaluate(() => [...document.querySelectorAll('[data-testid^="orders-nav-"]')].map((e) => (e as HTMLElement).dataset.testid!.replace('orders-nav-', '')));
      if (SHOTS && !names.length) await shot(LABEL);
      if (names.length) {
        const sec: Record<string, number> = {};
        for (const n of names) {
          await tid(page, `orders-nav-${n}`).click(); await page.waitForTimeout(600); await page.evaluate(() => window.scrollTo(0, 0)); sec[n] = await page.evaluate(() => document.documentElement.scrollHeight);
          if (SHOTS) await shot(n);
        }
        r.sectionHeights = sec; await tid(page, `orders-nav-${names[0]}`).click();
      }
      await page.locator('nav.tabs [data-tab="today"]').click(); await page.waitForTimeout(1200);
      const again = await record(page, () => tab(page).click()); r.revisit = { ...summary(again.frames) };
      // B2: a re-import over the Demo's existing orders
      await toSection(page, 'klouves'); await page.waitForTimeout(800);
      const re = await record(page, () => importFile(page)); r.reimportDemo = { ...summary(re.frames) };
      await context.close(); }
    // C: the first import of a farm that has none (a fresh phone, no Demo)
    { const { context, page } = await phone(browser, width); await tab(page).click(); await toSection(page, 'klouves'); await tid(page, 'orders-file').waitFor({ state: 'attached' }); await page.waitForTimeout(1800);
      const imp = await record(page, () => importFile(page)); r.firstImport = { ...summary(imp.frames) };
      r.heightAfterFirstImport = await page.evaluate(() => document.documentElement.scrollHeight);
      await context.close(); }
    (result.widths as Record<number, unknown>)[width] = r;
  }
  // jobs at 375 px (the pe-3 viewport) and at 320 px
  const jobs: Record<string, unknown> = {};
  for (const width of [375, 320]) for (const [id, job] of Object.entries(JOBS)) {
    const { context, page } = await phone(browser, width, job.at ?? NOON); await demo(page);
    await page.evaluate(() => window.scrollTo(0, 0)); const c = new Count(page);
    try { await job.run(c, page); jobs[`${id}@${width}`] = await c.cost(); } catch (e) { jobs[`${id}@${width}`] = `NOT MEASURED: ${String(e).split('\n')[0]}`; }
    await context.close();
  }
  result.jobs = jobs;
  writeFileSync(OUT, `${JSON.stringify(result, null, 1)}\n`);
  console.log(JSON.stringify(result));
});
