import { expect, test, type Page } from '@playwright/test';
import { spawn, type ChildProcess } from 'node:child_process';
import { fixClock } from './helpers/clock';
import { iphone } from './helpers/iphone';
import { openSettings } from './helpers/tabs';
import { loadDemoAndSettle } from './helpers/demo';

// PROBE ONLY (q-3b + q-2m, do not merge). The exact steps of notes-server-unreadable.spec.ts:34 (control) and notes-read-failed.spec.ts:29 (control), repeated, with time-stamped events recorded from the page:
// history calls, popstate/hashchange, pointer/click targets, sheet and notes DOM added/removed, writes to day_notes / settings and their errors, errors of the page. Nothing here changes what the app does.
test.describe.configure({ retries: 0 });
test.use({ viewport: { width: 375, height: 812 }, serviceWorkers: 'block' });

const BREAK = `(() => {
  const bad = (self) => { const n = (self.objectStore ? self.objectStore.name : self.name); if (sessionStorage.getItem('__breakRead') === '1' && n === 'settings') throw new DOMException('read refused by the test', 'UnknownError'); };
  for (const [proto, names] of [[IDBIndex.prototype, ['getAll', 'openCursor', 'openKeyCursor', 'get', 'count']], [IDBObjectStore.prototype, ['getAll', 'openCursor', 'get', 'count']]]) {
    for (const m of names) { const orig = proto[m]; proto[m] = function (...a) { bad(this); return orig.apply(this, a); }; }
  }
})();`;

const RECORDER = `(() => {
  const w = window; const buf = (w.__buf = w.__buf || []);
  const L = (m) => { const s = performance.now().toFixed(1) + ' ' + m; buf.push(s); try { if (w.__plog) w.__plog(s); } catch (_) {} };
  w.__L = L; L('DOC ' + location.hash + ' rs=' + document.readyState);
  const tid = (n) => (n && n.closest ? (n.closest('[data-testid]') || {getAttribute: () => null}).getAttribute('data-testid') : null);
  for (const fn of ['pushState', 'replaceState']) { const o = history[fn].bind(history); history[fn] = (st, u, url) => { L('history.' + fn + ' ' + String(url == null ? '' : url).replace(/^.*#/, '#') + ' (was ' + location.hash + ')'); return o(st, u, url); }; }
  for (const fn of ['back', 'forward', 'go']) { const o = history[fn].bind(history); history[fn] = (...a) => { L('history.' + fn + '(' + a.join(',') + ') at ' + location.hash); return o(...a); }; }
  addEventListener('popstate', () => L('popstate ' + location.hash)); addEventListener('hashchange', () => L('hashchange ' + location.hash));
  addEventListener('pagehide', () => L('pagehide')); addEventListener('error', (e) => L('ERROR ' + e.message)); addEventListener('unhandledrejection', (e) => L('REJECTION ' + (e.reason && (e.reason.name + ' ' + e.reason.message))));
  const snap = () => { const nt = document.querySelector('[data-testid=note-text]'); return 'sheet=' + (document.querySelector('[data-testid=sheet-jobs]') ? 1 : 0) + ' notesBox=' + (document.querySelector('[data-testid=notes]') ? 1 : 0) + ' notes=' + document.querySelectorAll('[data-testid=note]').length + ' input=' + (nt ? JSON.stringify(nt.value) : 'none') + ' alert=' + (document.querySelector('[data-testid=note-error]') ? 1 : 0); };
  w.__snap = snap;
  const rectOf = (id) => { const n = document.querySelector('[data-testid=' + id + ']'); if (!n) return 'none'; const r = n.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom].map(Math.round).join(','); };
  w.__rectOf = rectOf;
  for (const ev of ['pointerdown', 'pointerup', 'click']) document.addEventListener(ev, (e) => { const t = tid(e.target); L(ev + ' at ' + Math.round(e.clientX) + ',' + Math.round(e.clientY) + ' target=' + t + ' <' + (e.target.tagName || '') + '> noteAddRect=' + rectOf('note-add') + ' tasksRect=' + rectOf('tasks-counts') + ' ' + snap()); }, true);
  let lastTop = {}; const tick = () => { for (const id of ['note-add', 'tasks-counts']) { const r = rectOf(id); if (lastTop[id] !== r) { L('RECT ' + id + ' ' + r); lastTop[id] = r; } } requestAnimationFrame(tick); }; requestAnimationFrame(tick);
  document.addEventListener('input', (e) => { if (tid(e.target) === 'note-text') L('input note-text ' + snap()); }, true);
  const WATCH = /^(sheet-jobs|notes|note|note-text|note-add|error-state|note-error|tasks-counts|demo-banner|save-failed)$/;
  const start = () => new MutationObserver((ms) => { for (const m of ms) { for (const a of m.addedNodes) if (a.nodeType === 1) for (const el of [a, ...a.querySelectorAll('[data-testid]')]) { const id = el.getAttribute && el.getAttribute('data-testid'); if (id && WATCH.test(id)) L('+' + id); } for (const r of m.removedNodes) if (r.nodeType === 1) for (const el of [r, ...r.querySelectorAll('[data-testid]')]) { const id = el.getAttribute && el.getAttribute('data-testid'); if (id && WATCH.test(id)) L('-' + id); } } }).observe(document.documentElement, { childList: true, subtree: true });
  if (document.documentElement) start(); else document.addEventListener('DOMContentLoaded', start);
  for (const fn of ['add', 'put', 'delete']) { const o = IDBObjectStore.prototype[fn]; IDBObjectStore.prototype[fn] = function (...a) { const n = this.name; if (n !== 'day_notes' && n !== 'settings') { const r0 = o.apply(this, a); r0.addEventListener('error', () => L('IDBERR ' + fn + ' ' + n + ' ' + (r0.error && r0.error.name))); return r0; } let k = ''; if (n === 'settings') { const v = fn === 'delete' ? a[0] : a[0] && a[0].key; k = ' key=' + v; } if (n === 'day_notes' || (n === 'settings' && /^(readiness|tomorrow_notes|ui_state|worker_view)/.test(String(k.slice(5))))) { L('idb.' + fn + ' ' + n + k); const r = o.apply(this, a); r.addEventListener('success', () => L('idb.' + fn + ' ok ' + n + k)); r.addEventListener('error', () => L('IDBERR ' + fn + ' ' + n + k + ' ' + (r.error && r.error.name))); return r; } return o.apply(this, a); }; }
})();`;

let spinners: ChildProcess[] = [];
const spin = (): void => { for (let i = 0; i < 4; i++) spinners.push(spawn('sh', ['-c', 'timeout 120 sh -c "while :; do :; done"'], { stdio: 'ignore' })); };
const unspin = (): void => { for (const p of spinners) p.kill('SIGKILL'); spinners = []; };

async function arm(page: Page, log: string[]): Promise<void> {
  await page.exposeFunction('__plog', (s: string) => { log.push(`${(Number(process.hrtime.bigint() / 10000n) / 100).toFixed(2)} ${s}`); });
  await page.addInitScript(BREAK);
  await page.addInitScript(RECORDER);
}
const L = (page: Page, m: string): Promise<void> => page.evaluate((x) => (window as unknown as { __L: (s: string) => void }).__L(x), m).catch(() => undefined);
const T = (log: string[], re: RegExp): number => { const x = log.find((s) => re.test(s)); return x === undefined ? NaN : Number(x.split(' ')[0]); };
const rel = (log: string[]): string[] => { const t0 = Number(log[0]!.split(' ')[0]); return log.map((s) => { const [t, ...r] = s.split(' '); return `${(Number(t) - t0).toFixed(1)} ${r.join(' ')}`; }); };
const out = (tag: string, loaded: boolean, i: number, ok: boolean, log: string[], extra: string): void => {
  const tgt = tag === 'Q3B' ? 'note-add' : 'tasks-counts';
  const lines = rel(log);
  const mark = lines.findIndex((x) => (tag === 'Q3B' ? /SPEC fill returned/ : /SPEC settled/).test(x));
  const at = mark < 0 ? -1 : lines.findIndex((x, k) => k > mark && /pointerdown/.test(x));
  const tOf = (k: number): number => Number(lines[k]!.split(' ')[0]);
  const rects = lines.map((x, k) => [x, k] as const).filter(([x]) => x.includes(`RECT ${tgt} `) && !x.endsWith(' none'));
  const lastBefore = at < 0 ? NaN : (rects.filter(([, k]) => k < at).map(([, k]) => k).pop() ?? -1);
  const between = at < 0 ? -1 : rects.filter(([, k]) => k > at && lines.slice(at, k).every((y) => !/ click at /.test(y))).length;
  const downLine = at < 0 ? 'no-pointerdown' : lines[at]!.replace(/^[\d.]+ [\d.]+ /, '');
  const upLine = at < 0 ? '' : (lines.slice(at).find((y) => /pointerup/.test(y)) ?? '').replace(/^[\d.]+ [\d.]+ /, '');
  const gap = at < 0 || lastBefore < 0 ? 'n/a' : String(Math.round(tOf(at) - tOf(lastBefore)));
  const rej = lines.filter((x) => /REJECTION|IDBERR|ERROR/.test(x)).length;
  console.log(`${tag} i=${i} loaded=${loaded ? 1 : 0} ok=${ok ? 1 : 0} gapLastMoveToDown=${gap}ms moveBetweenDownAndClick=${between} downTarget=[${downLine.slice(0, 40)}] upTarget=[${upLine.slice(0, 40)}] rejections=${rej} ${extra}`);
  if (!ok || process.env.PROBE_VERBOSE) console.log(`${tag}-LOG i=${i}\n` + lines.join('\n'));
};

test('Q3B-PROBE q-3b: server notes, add a note (exact steps of notes-server-unreadable.spec.ts:34)', async ({ page }, info) => {
  const loaded = info.repeatEachIndex % 2 === 1; if (loaded) spin();
  const log: string[] = []; await arm(page, log);
  try {
    await fixClock(page); await iphone(page); await openSettings(page);
    await loadDemoAndSettle(page, 'demo-season-load');
    await page.evaluate(() => new Promise<void>((ok) => { const r = indexedDB.open('aloni'); r.onsuccess = () => { const tx = r.result.transaction('settings', 'readwrite'); tx.objectStore('settings').put({ key: 'readiness', value: { migration: '0039', advisor: true } }); tx.oncomplete = () => ok(); }; }));
    await page.reload();
    await L(page, 'SPEC reload returned');
    await page.getByTestId('tasks-counts').click();
    await L(page, 'SPEC tasks-counts click returned');
    const sheet = page.getByTestId('sheet-jobs');
    await sheet.getByTestId('note-text').fill('Ποτίστε το σπανάκι');
    await L(page, 'SPEC fill returned');
    await sheet.getByTestId('note-add').click();
    await L(page, 'SPEC note-add click returned');
    let ok = true;
    try { await expect(sheet.getByTestId('note').filter({ hasText: 'Ποτίστε το σπανάκι' })).toBeVisible({ timeout: 10_000 }); } catch { ok = false; }
    let extra = '';
    if (!ok) { extra = 'DUMP ' + await page.evaluate(() => { const w = window as unknown as { __snap: () => string }; const n = document.querySelector('[data-testid=notes]'); return `${location.hash} ${w.__snap()} notesText=${JSON.stringify((n as HTMLElement | null)?.innerText ?? null)} alerts=${JSON.stringify([...document.querySelectorAll('[role=alert]')].map((x) => (x as HTMLElement).innerText))}`; }).catch((e) => `dump failed ${String(e)}`); }
    out('Q3B', loaded, info.repeatEachIndex, ok, log, extra);
    expect.soft(ok).toBe(true);
  } finally { unspin(); }
});

test('Q3B-PROBE q-2m: notes box shows after tasks-counts (exact steps of notes-read-failed.spec.ts:29)', async ({ page }, info) => {
  const loaded = info.repeatEachIndex % 2 === 1; if (loaded) spin();
  const log: string[] = []; await arm(page, log);
  try {
    await fixClock(page); await iphone(page); await openSettings(page);
    await loadDemoAndSettle(page, 'demo-season-load');
    await L(page, 'SPEC settled');
    await page.getByTestId('tasks-counts').click();
    await L(page, 'SPEC tasks-counts click returned');
    const sheet = page.getByTestId('sheet-jobs');
    let ok = true;
    try { await expect(sheet.getByTestId('note-text')).toBeVisible({ timeout: 10_000 }); } catch { ok = false; }
    let extra = '';
    if (!ok) { extra = 'DUMP ' + await page.evaluate(() => `${location.hash} ${(window as unknown as { __snap: () => string }).__snap()}`).catch((e) => `dump failed ${String(e)}`); }
    out('Q2M', loaded, info.repeatEachIndex, ok, log, extra);
    expect.soft(ok).toBe(true);
  } finally { unspin(); }
});
