import { expect, test } from '@playwright/test';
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
    await page.addInitScript(() => {
      const DELAY: Record<string, number> = { label_uses: 700, job_spray: 450, job_plantings: 250, jobs: 900 };
      const own = Object.getOwnPropertyDescriptor(IDBRequest.prototype, 'onsuccess')!;
      Object.defineProperty(IDBRequest.prototype, 'onsuccess', { configurable: true, get() { return own.get!.call(this); }, set(h: ((this: IDBRequest, ev: Event) => unknown) | null) {
        const src = this.source as IDBIndex | IDBObjectStore | null; const store = src instanceof IDBIndex ? src.objectStore.name : src instanceof IDBObjectStore ? src.name : '';
        const ms = DELAY[store] ?? 0;
        own.set!.call(this, typeof h === 'function' && ms > 0 ? function (this: IDBRequest, ev: Event) { setTimeout(() => h.call(this, ev), ms); } : h);
      } });
    });
    await page.reload();
    await expect(page.locator(L.rei).first()).toBeVisible({ timeout: 30_000 });   // the REI line of the Demo season (fab-keep-guard: «rei-line» / «b-rei» are in every fixture)
    await page.waitForTimeout(1200);
    const seen = await page.evaluate(() => (window as unknown as { __v: string[] }).__v);
    expect(seen.length, 'the cut count was drawn at least once').toBeGreaterThan(0);
    expect(seen, `every version of «count|REI lines» that was ever on screen (the REI line must be there from the first frame that shows a count)`).toHaveLength(1);
    expect(seen[0], 'and it has REI lines').not.toMatch(/rei=0$/);
  });
}
