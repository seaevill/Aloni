import { beforeEach, describe, expect, it, vi } from 'vitest';

// hata-61: a screen's history entry is pushed in the SAME commit that shows it (a layout effect), not a frame later (a passive effect runs after the paint). A Back or a reload in that gap used to leave the app's entries, or
// bring back a sheet with the wrong address. The hooks are a small stand-in with preact's real ordering: a layout effect runs inside the commit, a passive effect only when `flushPassive` is called (after the paint).
const h = vi.hoisted(() => {
  interface Fx { deps?: unknown[]; run: () => void | (() => void); cleanup?: void | (() => void) }
  interface Host { refs: Array<{ current: unknown }>; fx: Fx[]; layout: Fx[]; passive: Fx[]; i: number; j: number }
  const state = { cur: undefined as Host | undefined };
  const reg = (run: () => void | (() => void), deps: unknown[] | undefined, isLayout: boolean): void => {
    const host = state.cur as Host; const k = host.j; host.j += 1;
    const old = host.fx[k];
    const changed = !old || !deps || !old.deps || deps.some((d, n) => !Object.is(d, (old.deps as unknown[])[n]));
    const e: Fx = old ?? { run };
    e.run = run; e.deps = deps; host.fx[k] = e;
    if (changed) (isLayout ? host.layout : host.passive).push(e);
  };
  return { state, reg };
});
vi.mock('preact/hooks', () => ({
  useRef: <T,>(v: T) => { const host = h.state.cur!; const k = host.i; host.i += 1; return (host.refs[k] ??= { current: v }) as { current: T }; },
  useEffect: (run: () => void | (() => void), deps?: unknown[]) => h.reg(run, deps, false),
  useLayoutEffect: (run: () => void | (() => void), deps?: unknown[]) => h.reg(run, deps, true),
}));
vi.mock('../../src/pwa/update', async () => { const { signal } = await import('@preact/signals'); return { dirty: signal(false) }; });

interface Screen { render: (fn: () => void) => void; flushPassive: () => void; unmount: () => void }
function screen(): Screen {
  const host = { refs: [], fx: [], layout: [], passive: [], i: 0, j: 0 } as unknown as { refs: Array<{ current: unknown }>; fx: Array<{ cleanup?: void | (() => void); run: () => void | (() => void) }>; layout: unknown[]; passive: unknown[]; i: number; j: number };
  const runAll = (list: unknown[]): void => { for (const e of list.splice(0) as Array<{ cleanup?: void | (() => void); run: () => void | (() => void) }>) { if (typeof e.cleanup === 'function') e.cleanup(); e.cleanup = e.run(); } };
  return {
    render: (fn) => { h.state.cur = host as never; host.i = 0; host.j = 0; fn(); h.state.cur = undefined; runAll(host.layout); },       // the commit: layout effects only
    flushPassive: () => runAll(host.passive),                                                                                          // after the paint
    unmount: () => { for (const e of host.fx) if (typeof e.cleanup === 'function') e.cleanup(); },
  };
}

// a browser history: entries, one pending traversal (history.back() lands later, as a task), the popstate listeners
function browser(first: string) {
  const entries: Array<{ state: unknown; hash: string }> = [{ state: null, hash: first }];
  let idx = 0; let pending: number | undefined; const listeners: Array<() => void> = [];
  const hashOf = (u: string): string => u.slice(u.indexOf('#'));
  Object.assign(globalThis, {
    window: { addEventListener: (_t: string, f: () => void) => { listeners.push(f); } },
    location: { get hash() { return (entries[idx] as { hash: string }).hash; }, get href() { return `http://x/${(entries[idx] as { hash: string }).hash}`; } },
    history: {
      get state() { return (entries[idx] as { state: unknown }).state; },
      pushState: (s: unknown, _t: string, u: string) => { entries.splice(idx + 1); entries.push({ state: s, hash: hashOf(u) }); idx += 1; },
      replaceState: (s: unknown, _t: string, u: string) => { entries[idx] = { state: s, hash: hashOf(u) }; },
      back: () => { pending = idx - 1; },
    },
  });
  return { entries, at: () => idx, settle: () => { if (pending !== undefined) { idx = pending; pending = undefined; for (const f of listeners) f(); } } };
}

beforeEach(() => { vi.resetModules(); });
async function load() {
  const nav = await import('../../src/ui/nav'); const bs = await import('../../src/ui/backstack');
  return { ...nav, ...bs };
}

describe('hata-61: a sheet takes its history entry in the commit that shows it', () => {
  it('the entry and the address are there right after the commit, before any passive effect; a Back then closes the sheet', async () => {
    const b = browser('#/demo/today');
    const m = await load();
    m.openSheet('job', 'j1');                                                    // the address names the sheet the moment it opens (hata-44)
    const close = vi.fn(() => { m.closeSheet(); });
    const s = screen();
    s.render(() => m.useBack(true, close, false, true));                         // the commit, no paint yet
    expect(history.state, 'the sheet\'s own entry exists before the paint').toEqual({ aloni: 1 });
    expect(location.hash).toBe('#/demo/today/sheet/job/j1');
    expect(b.entries.map((e) => e.hash), 'the entry under the sheet is clean').toEqual(['#/demo/today', '#/demo/today/sheet/job/j1']);
    history.back(); b.settle();                                                   // a Back before the paint
    expect(close).toHaveBeenCalledTimes(1);
    expect(location.hash).toBe('#/demo/today');
    s.flushPassive();                                                             // the late effects change nothing
    expect(b.entries).toHaveLength(2);
  });
});

describe('hata-61: the skip path of writeSheet (a screen removed its own entry)', () => {
  it('the Back its own close causes closes nothing else, and rewrites an address that still names the closed sheet', async () => {
    const b = browser('#/demo/today');
    const m = await load();
    const closeForm = vi.fn();
    const form = screen();
    form.render(() => m.useBack(true, closeForm)); form.flushPassive();             // a screen under the sheet owns an entry (painted: this test is about the skip, not the race)
    m.openSheet('job', 'j1');
    const sheet = screen();
    const closeSheet = vi.fn(() => { m.closeSheet(); });
    sheet.render(() => m.useBack(true, closeSheet, false, true)); sheet.flushPassive();
    expect(b.entries).toHaveLength(3);
    m.closeSheet();                                                              // the sheet's own close button: the sheet signal clears, then the screen leaves
    sheet.render(() => m.useBack(false, closeSheet, false, true)); sheet.flushPassive();   // its entry is removed at the end of the commit: history.back() + one skipped popstate
    await Promise.resolve();
    (b.entries[1] as { hash: string }).hash = '#/demo/today/sheet/job/j1';       // the entry under it still names the sheet that just closed (hata-44)
    b.settle();                                                                   // the traversal lands: popstate, skipped
    expect(closeSheet).not.toHaveBeenCalled();
    expect(closeForm, 'the skipped Back closes no other screen').not.toHaveBeenCalled();
    expect(location.hash, 'writeSheet cleaned the address it landed on').toBe('#/demo/today');
    expect(history.state).toEqual({ aloni: 1 });
    history.back(); b.settle();                                                   // the NEXT Back is a real one: it closes the form (the skip count is back to 0)
    expect(closeForm).toHaveBeenCalledTimes(1);
  });
});

describe('hata-61: a sheet that replaces another one takes over its entry', () => {
  it('the job sheet gives way to a planting sheet in one commit: no entry is removed and pushed again, no traversal is left in flight, and Back closes the planting sheet only', async () => {
    const b = browser('#/demo/today');
    const m = await load();
    m.openSheet('job', 'j1');
    const closeJob = vi.fn(); const closePlanting = vi.fn(() => { m.closeSheet(); });
    const job = screen(); job.render(() => m.useBack(true, closeJob, false, true)); job.flushPassive();
    m.openSheet('planting', 'p1');                                               // the row was tapped: the address names the planting
    job.unmount();                                                                // the commit: the job sheet goes away ...
    const planting = screen(); planting.render(() => m.useBack(true, closePlanting, false, true));   // ... and the planting sheet is drawn, with its entry, before the paint
    await Promise.resolve();                                                      // the end of the commit
    expect(b.entries.map((e) => e.hash)).toEqual(['#/demo/today', '#/demo/today/sheet/planting/p1']);
    expect(history.state).toEqual({ aloni: 1 });
    b.settle();                                                                   // nothing was left in flight: this changes nothing
    expect(b.at()).toBe(1);
    history.back(); b.settle();
    expect(closePlanting).toHaveBeenCalledTimes(1);
    expect(closeJob).not.toHaveBeenCalled();
    expect(location.hash).toBe('#/demo/today');
  });

  it('a sheet drawn LATER, while the traversal of the one it replaces is still in flight, waits for it and then takes its entry (no entry is left behind the traversal)', async () => {
    const b = browser('#/demo/today');
    const m = await load();
    m.openSheet('job', 'j1');
    const job = screen(); job.render(() => m.useBack(true, vi.fn(), false, true)); job.flushPassive();
    m.openSheet('planting', 'p1');
    job.unmount(); await Promise.resolve();                                       // the job sheet is gone: history.back() is asked for (it lands later)
    const closePlanting = vi.fn(() => { m.closeSheet(); });
    const planting = screen(); planting.render(() => m.useBack(true, closePlanting, false, true));   // the planting sheet is drawn in a LATER commit (its chunk had to load)
    expect(b.entries, 'no push while the traversal is in flight').toHaveLength(2);
    b.settle();                                                                   // the traversal lands: the job entry's place is taken by the planting's own
    expect(b.entries.map((e) => e.hash)).toEqual(['#/demo/today', '#/demo/today/sheet/planting/p1']);
    expect(b.at()).toBe(1);
    expect(history.state).toEqual({ aloni: 1 });
    history.back(); b.settle();
    expect(closePlanting).toHaveBeenCalledTimes(1);
    expect(location.hash).toBe('#/demo/today');
  });
  it('a screen closed before the traversal lands never pushed and takes nothing back', async () => {
    const b = browser('#/demo/today');
    const m = await load();
    m.openSheet('job', 'j1');
    const job = screen(); job.render(() => m.useBack(true, vi.fn(), false, true)); job.flushPassive();
    job.unmount(); await Promise.resolve();
    const later = screen(); later.render(() => m.useBack(true, vi.fn(), false, true)); later.flushPassive();
    later.unmount(); await Promise.resolve();                                     // gone again before the first traversal landed
    b.settle();
    expect(b.entries).toHaveLength(2);
    expect(b.at()).toBe(0);
  });
});

describe('hata-61: the half-second timer of a wait belongs to that wait', () => {
  it('a wait that popstate already emptied leaves no timer behind: a screen that waits in a LATER traversal is not pushed by the old deadline', async () => {
    vi.useFakeTimers();
    try {
      const b = browser('#/demo/today');
      const m = await load();
      m.openSheet('job', 'j1');
      const job = screen(); job.render(() => m.useBack(true, vi.fn(), false, true)); job.flushPassive();
      m.openSheet('planting', 'p1');
      job.unmount(); await Promise.resolve();                                     // traversal 1 in flight
      const p1 = screen(); p1.render(() => m.useBack(true, vi.fn(), false, true));  // the first wait (its timer is set at t=0, deadline 500)
      vi.advanceTimersByTime(100);
      b.settle();                                                                 // popstate empties the first wait before 500 ms
      expect(b.entries.map((e) => e.hash)).toEqual(['#/demo/today', '#/demo/today/sheet/planting/p1']);
      p1.flushPassive();
      m.openSheet('planting', 'p2');
      p1.unmount(); await Promise.resolve();                                      // traversal 2 in flight
      vi.advanceTimersByTime(100);                                                // t=200
      const p2 = screen(); p2.render(() => m.useBack(true, vi.fn(), false, true));  // a new screen enters the wait (its own deadline: t=700)
      vi.advanceTimersByTime(350);                                                // t=550: past the OLD deadline
      expect(b.entries, 'the old timer must not push the new screen early').toHaveLength(2);
      expect(b.at()).toBe(1);
      b.settle();                                                                 // its own popstate lands: now it is pushed
      expect(b.entries.map((e) => e.hash)).toEqual(['#/demo/today', '#/demo/today/sheet/planting/p2']);
      expect(history.state).toEqual({ aloni: 1 });
    } finally { vi.useRealTimers(); }
  });

  it('a waiting screen is still pushed by its own 500 ms when no popstate comes', async () => {
    vi.useFakeTimers();
    try {
      const b = browser('#/demo/today');
      const m = await load();
      m.openSheet('job', 'j1');
      const job = screen(); job.render(() => m.useBack(true, vi.fn(), false, true)); job.flushPassive();
      m.openSheet('planting', 'p1');
      job.unmount(); await Promise.resolve();
      const p1 = screen(); p1.render(() => m.useBack(true, vi.fn(), false, true));
      vi.advanceTimersByTime(499);
      expect(b.entries).toHaveLength(2);
      vi.advanceTimersByTime(2);
      expect(b.entries, 'the 500 ms fallback pushed it').toHaveLength(3);
      expect(history.state).toEqual({ aloni: 1 });
    } finally { vi.useRealTimers(); }
  });
});

describe('lp-13: the tap that opened a form is cleared in the commit that draws it, and an edit made right after that commit stays', () => {
  it('the opening tap does not make an untouched form ask; a tap between the commit and the passive effects still does', async () => {
    const b = browser('#/demo/today');
    const m = await load();
    const { dirty } = await import('../../src/pwa/update');
    const close = vi.fn();
    dirty.value = true;                                                           // the tap on the button that opens the form
    const s = screen();
    s.render(() => m.useBack(true, close, true));                                 // the commit that draws the form (layout effects)
    expect(dirty.value, 'the opening tap is cleared by the commit itself').toBe(false);
    dirty.value = true;                                                           // the farmer chooses something after the draw, before the passive effects run
    s.flushPassive();
    expect(dirty.value, 'the late passive effects must not wipe that edit').toBe(true);
    history.back(); b.settle();
    expect(close, 'the form asks first').not.toHaveBeenCalled();
    expect(m.leaveAsk.value).toBeDefined();
  });

  it('escape attempt: an untouched form closes on Back without asking', async () => {
    const b = browser('#/demo/today');
    const m = await load();
    const { dirty } = await import('../../src/pwa/update');
    const close = vi.fn();
    dirty.value = true;
    const s = screen(); s.render(() => m.useBack(true, close, true)); s.flushPassive();
    history.back(); b.settle();
    expect(close).toHaveBeenCalledTimes(1);
    expect(m.leaveAsk.value).toBeUndefined();
  });
});
