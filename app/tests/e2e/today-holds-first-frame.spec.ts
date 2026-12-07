import { expect, test, type Page } from '@playwright/test';
import { openSettings } from './helpers/tabs';

// q-2z (fab-keep-guard.spec.ts:70, «?today=b … unsigned», CI job 145450896619: «b-rei» rendered 0 times): Σήμερα was drawn from the tables that had loaded SO FAR. The spray, label and job-link tables load one by one after the parcels and plantings,
// so for a moment (measured 0.1 to 0.7 s on a loaded machine, longer on a slow phone) the cut count said «11 plantings» and no re-entry (REI) line and no hold were drawn; then the screen jumped to «2 plantings», the REI line and «9 on hold».
// A re-entry hold must never be missing from a screen that already states a count, so the safety part waits until every table it is computed from has been read (an unreadable table still counts as read: the screen then says «unknown»).
// Slow phone without CDP (as dl-1): every read of the three tables the holds are computed from answers after a fixed delay, and the jobs table (which only the ?today=b ledger reads on top of them) last. The screen must then never show ANY version of the cut count / REI lines other than the final one.
const AFTERNOON = '2026-11-20T10:30:00Z';
const LAYOUTS = [
  { name: 'Σήμερα', url: '/', count: '[data-testid=num-cut]', rei: '[data-testid=rei-line]', must: 'rei-line' },
  { name: 'Σήμερα ?today=b', url: '/?today=b', count: '[data-testid=b-nowait] .b-num, [data-testid=b-jobs] .b-num', rei: '[data-testid=b-rei]', must: 'b-rei' },
] as const;

for (const L of LAYOUTS) {
  test(`${L.name}: no version of the cut count is ever drawn without the REI lines (slow reads of the spray, label and job-link tables)`, async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.clock.setFixedTime(new Date(AFTERNOON));
    await page.goto(L.url);
    await openSettings(page);
    await page.getByTestId('demo-season-load').click();
    await expect(page.getByTestId('demo-banner')).toBeVisible();
    await page.locator('nav.tabs [data-tab="today"]').click();
    await expect(page.getByTestId('harvest-open')).toBeAttached();
    await page.addInitScript(([count, rei]) => {
      const w = window as unknown as { __v: string[] }; w.__v = [];
      const look = (): void => {
        const c = [...document.querySelectorAll(count!)].map((e) => e.textContent?.trim() ?? '').join('/'); if (c === '') return;
        const v = `${c}|rei=${document.querySelectorAll(rei!).length}`; if (w.__v[w.__v.length - 1] !== v) w.__v.push(v);
      };
      new MutationObserver(look).observe(document, { subtree: true, childList: true, characterData: true });
    }, [L.count, L.rei] as const);
    await slowReads(page, { label_uses: 700, job_spray: 450, job_plantings: 250, jobs: 900 });
    await page.reload();
    await expect(page.locator(L.rei).first()).toBeVisible({ timeout: 30_000 });   // the REI line of the Demo season (fab-keep-guard: «rei-line» / «b-rei» are in every fixture)
    await page.waitForTimeout(1200);
    const seen = await page.evaluate(() => (window as unknown as { __v: string[] }).__v);
    expect(seen.length, 'the cut count was drawn at least once').toBeGreaterThan(0);
    expect(seen, `every version of «count|REI lines» that was ever on screen (the REI line must be there from the first frame that shows a count)`).toHaveLength(1);
    expect(seen[0], 'and it has REI lines').not.toMatch(/rei=0$/);
  });
}

// Every read of the named stores answers after a fixed delay (a slow phone without CDP, as dl-1); the other stores answer at once.
async function slowReads(page: Page, delay: Record<string, number>): Promise<void> {
  await page.addInitScript((DELAY) => {
    const own = Object.getOwnPropertyDescriptor(IDBRequest.prototype, 'onsuccess')!;
    Object.defineProperty(IDBRequest.prototype, 'onsuccess', { configurable: true, get() { return own.get!.call(this); }, set(h: ((this: IDBRequest, ev: Event) => unknown) | null) {
      const src = this.source as IDBIndex | IDBObjectStore | null; const store = src instanceof IDBIndex ? src.objectStore.name : src instanceof IDBObjectStore ? src.name : '';
      const ms = DELAY[store] ?? 0;
      own.set!.call(this, typeof h === 'function' && ms > 0 ? function (this: IDBRequest, ev: Event) { setTimeout(() => h.call(this, ev), ms); } : h);
    } });
  }, delay);
}

// q-2z-b: records from the FIRST frame (the observer is installed before the page loads, and looks at every DOM change), one entry per distinct state of: the cut count, the conditions block (weather strip + REI and urgent lines), the REI lines, the urgent line.
type Frame = { cut: string; cond: boolean; rei: number; urgent: number };
async function recordFrames(page: Page): Promise<void> {
  await page.addInitScript(() => {
    const w = window as unknown as { __f: Frame[] }; w.__f = [];
    const look = (): void => {
      const f = { cut: [...document.querySelectorAll('[data-testid=num-cut]')].map((e) => e.textContent?.trim() ?? '').join('/'), cond: document.querySelector('[data-testid=conditions]') !== null,
        rei: document.querySelectorAll('[data-testid=rei-line]').length, urgent: document.querySelectorAll('[data-testid=urgent]').length };
      const l = w.__f[w.__f.length - 1]; if (!l || l.cut !== f.cut || l.cond !== f.cond || l.rei !== f.rei || l.urgent !== f.urgent) w.__f.push(f);
    };
    new MutationObserver(look).observe(document, { subtree: true, childList: true, characterData: true }); look();
  });
}
const framesOf = (page: Page) => page.evaluate(() => (window as unknown as { __f: Frame[] }).__f);

// Loads the Demo season (fast reads), then reloads as a slow phone and returns every frame from the first one to a settled screen.
async function slowFrames(page: Page, delay: Record<string, number>): Promise<Frame[]> {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.clock.setFixedTime(new Date(AFTERNOON));
  await page.goto('/');
  await openSettings(page);
  await page.getByTestId('demo-season-load').click();
  await expect(page.getByTestId('demo-banner')).toBeVisible();
  await page.locator('nav.tabs [data-tab="today"]').click();
  await expect(page.getByTestId('harvest-open')).toBeAttached();
  await recordFrames(page);
  await slowReads(page, delay);
  await page.reload();
  await expect(page.locator('[data-testid=rei-line]').first()).toBeVisible({ timeout: 30_000 });
  await page.waitForTimeout(1500);
  return framesOf(page);
}

// A frame that draws the cut count or the conditions block states «what is free to cut / what is held»: it must carry the hold lines (REI or urgent) from that very frame.
const unheld = (frames: Frame[]): Frame[] => frames.filter((f) => (f.cut !== '' || f.cond) && f.rei + f.urgent === 0);

// #1152 SHOULD 1: the conditions block was only ever checked once the cut count was drawn (the first test starts recording at the count), so removing its own gate in Today.tsx stayed green.
test('Σήμερα: the conditions block (weather, REI and urgent lines) is never drawn before the hold tables are read', async ({ page }) => {
  const frames = await slowFrames(page, { label_uses: 700, job_spray: 450, job_plantings: 250 });
  expect(frames.length, 'the screen was recorded from the first frame').toBeGreaterThan(0);
  expect(frames.filter((f) => f.cond && f.rei + f.urgent === 0), 'a conditions block without any REI or urgent line').toEqual([]);
  const last = frames[frames.length - 1]!;
  expect(last.cond, 'the settled screen has the conditions block').toBe(true);
  expect(last.rei, 'and its REI lines').toBeGreaterThan(0);
});

// #1152 SHOULD 2: holdsRead waits for THREE tables, but the first test delays them in one fixed order, so only the last to arrive (label_uses) decided the gate. Each table in turn arrives last here (the other two arrive earlier, in different orders).
const LAST: ReadonlyArray<[string, Record<string, number>]> = [
  ['label_uses', { job_spray: 100, job_plantings: 300, label_uses: 800 }],
  ['job_spray', { label_uses: 100, job_plantings: 300, job_spray: 800 }],
  ['job_plantings', { label_uses: 100, job_spray: 300, job_plantings: 800 }],
];
for (const [last, delay] of LAST) {
  test(`Σήμερα: ${last} is the last table to arrive: neither the cut count nor the conditions block is drawn before it`, async ({ page }) => {
    const frames = await slowFrames(page, delay);
    expect(unheld(frames), `frames that draw the cut count or the conditions block without REI/urgent lines (${last} arrives last)`).toEqual([]);
    expect(new Set(frames.filter((f) => f.cut !== '').map((f) => f.cut)).size, 'the cut count has one version only').toBe(1);
  });
}
