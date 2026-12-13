import { expect, test, type Page } from '@playwright/test';
import { openSettings } from './helpers/tabs';

// op-2b (1/2), F2 (docs/reviews/2026-12-10-op-2-today-standard-vs-b.md §3.2): the cut count must never be on screen in a frame that lacks the safety rows: the named re-entry (REI) lines, the NAMED unknown waiting periods
// (at most three, then «+N») and the hold row. Measured on `main` for ?today=b: one frame in each of four runs drew «4 φυτεύσεις» with none of them (the old REI lines were hidden by today-b.css, B had not drawn its own).
// op-2b (1/2) changes no pixel of the default screen (its safety lines are one component, SafetyBlock); this test is the net under it and under the B preview until B goes (2/2).
// Every frame is recorded from the first one (the observer is installed before the page loads, it also sees the attribute that switches the old blocks off) and only what is VISIBLE counts (a node hidden by CSS is not a row).
// Each table the holds are computed from is in turn the last to arrive; the jobs table, which only B reads on top of them, arrives last of all.
const AFTERNOON = '2026-11-20T10:30:00Z';
const LAYOUTS = [
  // «unknown»: the lines that NAME an unknown waiting period (Σήμερα: the urgent line names one; B: one row per planting, at most three); «hold»: the line that says how many wait.
  { name: 'Σήμερα', url: '/', named: 1, count: '[data-testid=num-cut]', rei: '[data-testid=rei-line]', unknown: '[data-testid=urgent]', hold: '[data-testid=today-held]' },
  { name: 'Σήμερα ?today=b', url: '/?today=b', named: 2, count: '[data-testid=num-cut], [data-testid=b-nowait] .b-num', rei: '[data-testid=rei-line], [data-testid=b-rei]', unknown: '[data-testid=urgent], [data-testid=b-unknown]', hold: '[data-testid=today-held], [data-testid=b-held]' },
] as const;
const LAST: ReadonlyArray<[string, Record<string, number>]> = [
  ['label_uses', { job_spray: 100, job_plantings: 300, label_uses: 800, jobs: 1000 }],
  ['job_spray', { label_uses: 100, job_plantings: 300, job_spray: 800, jobs: 1000 }],
  ['job_plantings', { label_uses: 100, job_spray: 300, job_plantings: 800, jobs: 1000 }],
];

type Frame = { cut: string; rei: number; unknown: number; hold: number };

async function slowReads(page: Page, delay: Record<string, number>): Promise<void> {
  await page.addInitScript((DELAY) => {
    const own = Object.getOwnPropertyDescriptor(IDBRequest.prototype, 'onsuccess')!;
    Object.defineProperty(IDBRequest.prototype, 'onsuccess', { configurable: true, get() { return own.get!.call(this); }, set(h: ((this: IDBRequest, ev: Event) => unknown) | null) {
      const src = this.source as IDBIndex | IDBObjectStore | null; const store = src instanceof IDBIndex ? src.objectStore.name : src instanceof IDBObjectStore ? src.name : '';
      const ms = DELAY[store] ?? 0;
      const w = window as unknown as { __wait: { pending: number; arrived: Record<string, number> } };
      w.__wait ??= { pending: 0, arrived: {} };
      own.set!.call(this, typeof h === 'function' && ms > 0 ? function (this: IDBRequest, ev: Event) { w.__wait.pending++; setTimeout(() => { try { h.call(this, ev); } finally { w.__wait.pending--; w.__wait.arrived[store] = (w.__wait.arrived[store] ?? 0) + 1; } }, ms); } : h);
    } });
  }, delay);
}

async function recordFrames(page: Page, sel: { count: string; rei: string; unknown: string; hold: string }): Promise<void> {
  await page.addInitScript((S) => {
    const w = window as unknown as { __f: Frame[] }; w.__f = [];
    const shown = (q: string): Element[] => [...document.querySelectorAll(q)].filter((e) => (e as HTMLElement).checkVisibility());
    const look = (): void => {
      const f = { cut: shown(S.count).map((e) => e.textContent?.trim() ?? '').join('/'), rei: shown(S.rei).length, unknown: shown(S.unknown).length, hold: shown(S.hold).length };
      const l = w.__f[w.__f.length - 1]; if (!l || l.cut !== f.cut || l.rei !== f.rei || l.unknown !== f.unknown || l.hold !== f.hold) w.__f.push(f);
    };
    new MutationObserver(look).observe(document, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ['data-b', 'open', 'hidden', 'class', 'style'] }); look();
  }, sel);
}

for (const L of LAYOUTS) for (const [last, delay] of LAST) {
  test(`${L.name}: no frame shows the cut count without the named REI lines, the named unknown waits and the hold row (${last} arrives last)`, async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.clock.setFixedTime(new Date(AFTERNOON));
    await page.goto(L.url);
    await openSettings(page);
    await page.getByTestId('demo-season-load').click();
    await expect(page.getByTestId('demo-banner')).toBeVisible();
    await page.locator('nav.tabs [data-tab="today"]').click();
    await expect(page.getByTestId('harvest-open')).toBeAttached();
    await recordFrames(page, L);
    await slowReads(page, delay);
    await page.reload();
    await expect(page.locator(L.rei).first()).toBeVisible({ timeout: 30_000 });
    // State, not time: every delayed read has been delivered (none pending, the table meant to come last has arrived), the settled screen is up, and the frame log stayed unchanged over 3 consecutive double-rAF passes.
    await expect.poll(() => page.evaluate((lastTable) => { const w = window as unknown as { __wait?: { pending: number; arrived: Record<string, number> } }; return !!w.__wait && w.__wait.pending === 0 && (w.__wait.arrived[lastTable] ?? 0) > 0; }, last), { timeout: 30_000 }).toBe(true);
    await expect.poll(() => page.evaluate(async () => {
      const w = window as unknown as { __f: Frame[] };
      const frames = (): Promise<void> => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r())));
      const n = w.__f.length;
      for (let i = 0; i < 3; i++) { await frames(); if (w.__f.length !== n) return false; }
      return true;
    }), { timeout: 30_000 }).toBe(true);
    const frames = await page.evaluate(() => (window as unknown as { __f: Frame[] }).__f);
    const done = frames[frames.length - 1]!;
    expect(done.cut, 'the settled screen states a cut count').not.toBe('');
    expect(done.rei, 'and its REI lines').toBeGreaterThan(0);
    expect(done.unknown, `and the unknown waiting periods of the Demo season by name (${L.named})`).toBe(L.named);
    expect(done.hold, 'and the hold row').toBeGreaterThan(0);
    // the old blocks hand over to B's rows in one commit, so the NUMBER of named waits may differ between the two (one urgent line, then B's rows); what may never differ is that every REI line, a named wait and the hold line are there
    const bare = frames.filter((f) => f.cut !== '' && (f.rei !== done.rei || f.unknown < 1 || f.hold < 1));
    expect(bare, 'frames that state the cut count without the full set of safety rows').toEqual([]);
  });
}
