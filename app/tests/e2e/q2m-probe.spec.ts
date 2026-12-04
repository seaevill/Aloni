import { expect, test } from '@playwright/test';
import { fixClock } from './helpers/clock';
import { iphone } from './helpers/iphone';
import { openSettings } from './helpers/tabs';

// PROBE ONLY (q-2m, do not merge). Same steps as notes-read-failed.spec.ts:29, plus listeners that record when the «tasks-counts» row moved and where the tap landed.
test.describe.configure({ retries: 0 });
test.use({ viewport: { width: 375, height: 812 }, serviceWorkers: 'block' });

const BREAK = `(() => {
  const bad = (self) => { const n = (self.objectStore ? self.objectStore.name : self.name); if (sessionStorage.getItem('__breakRead') === '1' && n === 'settings') throw new DOMException('read refused by the test', 'UnknownError'); };
  for (const [proto, names] of [[IDBIndex.prototype, ['getAll', 'openCursor', 'openKeyCursor', 'get', 'count']], [IDBObjectStore.prototype, ['getAll', 'openCursor', 'get', 'count']]]) {
    for (const m of names) { const orig = proto[m]; proto[m] = function (...a) { bad(this); return orig.apply(this, a); }; }
  }
})();`;

test('probe q-2m', async ({ page }, info) => {
  await page.addInitScript(BREAK);
  await fixClock(page);
  await iphone(page);
  await openSettings(page);
  await page.getByTestId('demo-season-load').click();
  await page.evaluate(() => {
    const w = window as any; w.__log = []; const t0 = performance.now();
    const L = (m: string) => w.__log.push(`${(performance.now() - t0).toFixed(0)} ${m}`);
    const q = () => document.querySelector('[data-testid="tasks-counts"]');
    let el: Element | null = null; let top = -999; w.__shifts = []; w.__down = null;
    const tick = () => { const n = q(); if (n !== el) { L(`tasks-counts ${el ? 'REPLACED' : 'ADDED'} ${n ? '' : '(gone)'}`); el = n; } const t = n ? Math.round(n.getBoundingClientRect().top + scrollY) : -1; if (t !== top) { L(`tasks-counts top ${t} doc ${document.documentElement.scrollHeight}`); if (top !== -999) w.__shifts.push(performance.now() - t0); top = t; } requestAnimationFrame(tick); }; tick();
    for (const ev of ['pointerdown', 'pointerup', 'click']) document.addEventListener(ev, (e) => { if (ev === 'pointerdown' && w.__down === null) w.__down = performance.now() - t0; const n = q(); const r = n?.getBoundingClientRect(); const me = e as MouseEvent; const tg = e.target as HTMLElement; L(`${ev} at ${Math.round(me.clientX)},${Math.round(me.clientY)} rect ${r ? [r.left, r.top, r.right, r.bottom].map(Math.round).join(',') : 'none'} target ${tg.tagName}.${tg.className}[${tg.closest?.('[data-testid]')?.getAttribute('data-testid')}] scrollY ${Math.round(scrollY)}`); }, true);
    for (const fn of ['replaceState', 'pushState'] as const) { const orig = history[fn].bind(history); (history as any)[fn] = (st: unknown, u: string, url?: string | URL | null) => { L(`history.${fn} ${String(url ?? '').replace(/^.*#/, '#')} (was ${location.hash})`); return orig(st, u, url); }; }
    window.addEventListener('popstate', () => L(`popstate ${location.hash}`)); window.addEventListener('hashchange', () => L(`hashchange ${location.hash}`));
    new MutationObserver((ms) => { for (const m of ms) { for (const a of Array.from(m.addedNodes)) if (a instanceof Element) { const id = a.getAttribute('data-testid') ?? a.querySelector?.('[data-testid]')?.getAttribute('data-testid'); if (id) L(`+${id}`); } for (const r of Array.from(m.removedNodes)) if (r instanceof Element && /sheet/.test(r.getAttribute('data-testid') ?? '')) L(`-${r.getAttribute('data-testid')}`); } }).observe(document.documentElement, { childList: true, subtree: true });
  });
  await expect(page.locator('nav.tabs [data-tab="today"]')).toHaveAttribute('aria-current', 'page');
  await expect(page.getByTestId('demo-banner')).toBeVisible();
  await page.evaluate(() => { (window as any).__log.push(`${((performance.now()) - 0).toFixed(0)}(abs) SPEC-SETTLED`); (window as any).__settled = performance.now(); });
  await page.getByTestId('tasks-counts').click();
  await page.waitForTimeout(1500);
  const ok = await page.getByTestId('sheet-jobs').getByTestId('note-text').isVisible();
  const r = await page.evaluate(() => { const w = window as any; const down: number | null = w.__down; const sh: number[] = w.__shifts; return { log: w.__log as string[], n: sh.length, last: sh.length ? Math.round(sh[sh.length - 1]!) : -1, down: down === null ? -1 : Math.round(down), after: down === null ? -1 : sh.filter((s) => s >= down).length }; });
  console.log(`Q2M ${info.project.name} ok=${ok} shifts=${r.n} lastShift=${r.last} pointerdown=${r.down} gap=${r.down - r.last} shiftsAfterDown=${r.after}`);
  if (!ok || r.after > 0 || r.log.some((x) => /history\.(replace|push)State #\/\w+\/\w+ \(was #\/\w+\/\w+\/sheet/.test(x))) console.log('Q2M-LOG\n' + r.log.join('\n'));
  expect.soft(ok).toBe(true);
});
