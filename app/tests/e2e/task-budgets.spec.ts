import { readFileSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';
import { iphone } from './helpers/iphone';
import { goTab, openOrders, openSettings, openWorkerView } from './helpers/tabs';
import { fixClock } from './helpers/clock';
import { loadDemoAndSettle } from './helpers/demo';
import { closeSheetAndSettle } from './helpers/sheet';
import { Count } from './helpers/tap-count';
import { overBudget, type BudgetFile, type Measured } from '../helpers/tap-budget';

// pe-3, the task-budget ratchet: seven farmer tasks are driven in the full-season Demo (375×812, fixed clock) and what they cost (taps, typed characters, choices, scrolled pixels, screens) is compared with the
// committed budget (tests/fixtures/tap-budgets.json). Counts are exact, scrolled pixels get 5 %. A budget only goes down; raising one needs a «tap-budgets: <key>» line in docs/DECISIONS.md (unit test).
const FILE = JSON.parse(readFileSync(new URL('../fixtures/tap-budgets.json', import.meta.url), 'utf8')) as BudgetFile;
const PRINT = process.env.TASK_BUDGETS_PRINT === '1';   // prints the measured JSON to paste into the budget file (first run of a new browser, or after a slice lowered a number)
const NOON = '2026-11-20T10:30:00Z';     // 12:30 in Athens
const MORNING = '2026-11-20T05:00:00Z';  // 07:00 in Athens, before the 12:00 switch of the loads board

test.use({ viewport: { width: 375, height: 812 } });
const tid = (page: Page, id: string) => page.getByTestId(id);
const settled = (page: Page) => page.evaluate(() => new Promise<void>((ok) => requestAnimationFrame(() => requestAnimationFrame(() => ok()))));

async function ownerStart(page: Page, instant = NOON): Promise<Count> {
  await fixClock(page, instant);
  await iphone(page);
  await openSettings(page);
  await loadDemoAndSettle(page, 'demo-season-load');
  await expect(tid(page, 'demo-banner')).toBeVisible();
  await goTab(page, 'today');
  await expect(tid(page, 'cut-today')).toBeVisible();
  await page.evaluate(() => window.scrollTo(0, 0)); await settled(page);
  return new Count(page);
}
async function workerStart(page: Page): Promise<Count> {
  await ownerStart(page);
  await goTab(page, 'more');
  await openWorkerView(page);
  await expect(tid(page, 'worker-app')).toBeVisible();
  await expect(tid(page, 'worker-job').first()).toBeAttached();
  const ack = tid(page, 'worker-data-ack');   // a fresh phone has not seen the privacy card: acknowledge it and wait until it has folded, or the page is 500 px taller for a moment (WebKit, CI)
  await expect(ack).toBeVisible();
  await ack.click();
  await expect(ack).toHaveCount(0);
  await expect(tid(page, 'worker-data')).not.toHaveAttribute('open', '');
  await page.evaluate(() => window.scrollTo(0, 0)); await settled(page);
  return new Count(page);
}
/** A block chip of the Παραγγελίες tab is one counted tap, when the tab has a chip row (op-4b); while it shows every block at once there is nothing to tap and the count is the one of main. */
const chipTap = async (c: Count, page: Page, name: string): Promise<void> => { const chip = tid(page, `orders-nav-${name}`); await page.getByTestId('orders-tab').waitFor(); if (await chip.count()) await c.tap(chip); };
const chipOf = (page: Page, parcel: string) => page.locator('div', { has: page.locator('h3', { hasText: new RegExp(`^${parcel}$`) }) }).getByTestId('harvest-chip').filter({ hasText: /^\s*Σπανάκι\s*$/ }).first();

const TASKS: Record<string, { start: (page: Page) => Promise<Count>; run: (c: Count, page: Page) => Promise<void> }> = {
  // O2: see the order gap per crop (today before 12:00, tomorrow after), and per client
  O2: { start: (p) => ownerStart(p), run: async (c, page) => {
    await c.tap(page.locator('nav.tabs [data-tab="orders"]'));
    await c.see(page.locator('[data-testid="loads-panel"] h2'));
    await expect(tid(page, 'tomorrow-row').first()).toBeVisible();   // the read-only parts must have something to read: an emptied board would otherwise pass as a «lower» scroll
    expect(await tid(page, 'tomorrow-row').count()).toBeGreaterThan(0);
    for (const row of await tid(page, 'tomorrow-row').all()) await c.see(row);
    await chipTap(c, page, 'dispatch');
    await c.see(tid(page, 'dispatch-date'));
    expect(await tid(page, 'dispatch-client').count()).toBeGreaterThan(0);
    for (const client of await tid(page, 'dispatch-client').all()) await c.see(client);
    await c.tap(tid(page, 'dispatch-tomorrow'), true);
    await c.see(tid(page, 'dispatch-date'));
    expect(await tid(page, 'dispatch-client').count()).toBeGreaterThan(0);
    for (const client of await tid(page, 'dispatch-client').all()) await c.see(client);
  } },
  // O4: the owner records a harvest: 12 crates of Σπανάκι from Μεγάλος Κάμπος, cut by Νίκος, to the store
  O4: { start: (p) => ownerStart(p), run: async (c, page) => {
    await c.tap(tid(page, 'harvest-open'));
    await c.tap(chipOf(page, 'Μεγάλος Κάμπος'), true);
    await c.type(tid(page, 'harvest-crates'), '12');
    await c.tap(tid(page, 'harvest-cutby-option').filter({ hasText: 'Νίκος' }), true);
    await c.tap(tid(page, 'harvest-dest-store'), true);
    await c.tap(page.locator('main button', { hasText: /^Καταγραφή$/ }));
    await expect(tid(page, 'harvest-saved')).toBeVisible();
  } },
  // S1 (rk-4, lp-19): the owner records a spray from Σήμερα: Σπανάκι · Πευκάκια, copper hydroxide, Νίκος, «1 hour before», a dose TYPED by the person (0,2, the number the label shows) with the unit chosen by the person (kg/στρ.), Save.
  // Nothing here uses «Ίδια με την ετικέτα»: the dose is never copied from the label. Taken before the redesign of the form: from here on the number only goes down.
  S1: { start: (p) => ownerStart(p), run: async (c, page) => {
    await c.tap(tid(page, 'spray-open'));
    await c.tap(tid(page, 'spray-planting').filter({ hasText: 'Σπανάκι' }).first(), true);
    await c.tap(page.getByRole('button', { name: 'Υδροξείδιο του χαλκού 35% WG', exact: true }), true);
    await c.tap(page.getByRole('button', { name: 'Νίκος', exact: true }), true);
    await c.tap(tid(page, 'startchip.h1'), true);
    await c.type(tid(page, 'spray-dose'), '0,2');
    await c.tap(tid(page, 'spray-units').getByRole('button', { name: 'kg/στρ.', exact: true }), true);
    await c.tap(tid(page, 'spray-save'));
    await expect(tid(page, 'spray-saved')).toBeVisible();
  } },
  // O5-note: the current substitute for «assign non-spray work»: a note for tomorrow in the Εργασίες sheet (the job form plans a spray only)
  'O5-note': { start: (p) => ownerStart(p), run: async (c, page) => {
    await c.tap(tid(page, 'tasks-counts'));
    await c.type(tid(page, 'note-text'), 'Βοτάνισμα Λάκκα - Νίκος');
    await c.tap(tid(page, 'note-add'));
    await expect(page.locator('.ds-sheet').last().getByTestId('note').filter({ hasText: 'Βοτάνισμα' })).toHaveCount(1);
  } },
  // O7: a client wants 10 crates of spinach tomorrow
  O7: { start: (p) => ownerStart(p), run: async (c, page) => {
    await c.tap(page.locator('nav.tabs [data-tab="orders"]'));
    await chipTap(c, page, 'dispatch');
    await c.tap(tid(page, 'open-customers'));
    await c.tap(tid(page, 'customer').filter({ hasText: 'Πελάτης Α' }), true);
    await c.tap(tid(page, 'order-crop-spinach'), true);
    await c.type(tid(page, 'order-crates'), '10');
    await c.tap(tid(page, 'order-save'));
    await expect(tid(page, 'order-saved')).toBeVisible();
  } },
  // O8: at 07:00, see what leaves today per client and mark one load as loaded
  O8: { start: (p) => ownerStart(p, MORNING), run: async (c, page) => {
    await c.tap(page.locator('nav.tabs [data-tab="orders"]'));
    await c.see(page.locator('[data-testid="loads-panel"] h2'));
    await c.see(tid(page, 'dispatch-date'));
    expect(await tid(page, 'dispatch-client').count()).toBeGreaterThan(0);   // see O2: an emptied dispatch list must not pass as a lower scroll
    for (const client of await tid(page, 'dispatch-client').all()) await c.see(client);
    expect(await tid(page, 'tomorrow-open').filter({ hasText: 'Σπανάκι' }).count()).toBeGreaterThan(0);
    await c.tap(tid(page, 'tomorrow-open').filter({ hasText: 'Σπανάκι' }), true);
    const sheet = page.locator('.ds-sheet').last();
    const btn = sheet.getByTestId('tomorrow-loaded').first();
    const before = (await btn.innerText()).trim();
    await c.tap(btn);
    await expect(btn).not.toHaveText(before);
    await closeSheetAndSettle(page); c.taps += 1;
  } },
  // W1: the worker (Νίκος) marks his first job of today done
  W1: { start: workerStart, run: async (c, page) => {
    for (const job of await tid(page, 'worker-job').all()) await c.see(job);
    await c.tap(tid(page, 'job-done').first());
    const start = tid(page, 'worker-start');
    if (await start.count()) {
      const end = await tid(page, 'worker-time').inputValue();
      await c.pick(start, new Date(Date.parse(`${end}:00Z`) - 3_600_000).toISOString().slice(0, 16));
    }
    await c.tap(tid(page, 'job-confirm'));
    await expect(tid(page, 'worker-finished').first()).toContainText('Bacillus thuringiensis', { timeout: 20_000 });   // the app holds the action 10 s (undo) before it writes it
  } },
  // W2: the worker records a harvest of 12 crates of Σπανάκι (Μεγάλος Κάμπος) to the store
  W2: { start: workerStart, run: async (c, page) => {
    await c.tap(tid(page, 'worker-tab-harvest'));
    await c.tap(chipOf(page, 'Μεγάλος Κάμπος'), true);
    await c.tap(tid(page, 'harvest-more10'));
    await c.tap(tid(page, 'harvest-more'));
    await c.tap(tid(page, 'harvest-more'));
    await expect(tid(page, 'harvest-count')).toContainText('12');
    await c.tap(tid(page, 'harvest-dest-store'), true);
    await c.tap(page.locator('[data-testid="worker-app"] button', { hasText: /^Καταγραφή$/ }));
    await expect(tid(page, 'harvest-saved-line')).toBeVisible();
  } },
};

for (const [id, task] of Object.entries(TASKS)) {
  test(`${id} costs no more taps, characters, choices, scrolled pixels and screens than the committed budget`, async ({ page, browserName }) => {
    test.setTimeout(90_000);
    const count = await task.start(page);
    await task.run(count, page);
    const measured: Measured = Object.fromEntries(Object.entries(await count.cost()).map(([k, v]) => [`${id}.${k}`, v]));
    if (PRINT || process.env.CI) console.log(`TASK_BUDGETS ${browserName} ${JSON.stringify(measured)}`);
    const entry = FILE.browsers[browserName];
    expect(entry, `no budget for ${browserName}: run with TASK_BUDGETS_PRINT=1 and commit the printed numbers as baseline and budget\n${JSON.stringify(measured)}`).toBeTruthy();
    const budget = Object.fromEntries(Object.entries(entry!.budget).filter(([k]) => k.startsWith(`${id}.`)));
    expect(overBudget(measured, budget, FILE.scrollTolerance), `measured ${JSON.stringify(measured)}`).toEqual([]);
  });
}
