import { useEffect, useLayoutEffect, useRef } from 'preact/hooks';
import { signal } from '@preact/signals';
import { dirty } from '../pwa/update';
import { pushEntry, writeSheet } from './nav';

// The Back gesture closes the open sub-screen instead of leaving the app (T7, 2026-11-19). A screen that opens a sub-screen or a form calls `useBack(active, close)`: opening pushes a history entry,
// Back (popstate) calls `close`, and closing from the screen's own button removes the entry again. A form with something typed (`askIfDirty`) first ASKS «Να φύγω χωρίς αποθήκευση;».
export const tabReset = signal(0);                              // bumps when the active tab is tapped again: its sub-screens close
/** How many open screens ask before they are left (a form with its question switched on): a tab tap asks only while one is open. */
export const guarding = signal(0);
export const leaveAsk = signal<{ stay: () => void; go: () => void } | undefined>(undefined);

// ONE popstate listener serves every screen. Each screen that pushed a history entry is on a stack: a Back (popstate) closes ONLY the top-most one, and an entry a screen removes itself (its own close button, a tab tap) is skipped,
// so a sheet opened from a sub-screen closes alone and the sub-screen under it stays open.
interface Entry { handle: () => void; waiting?: () => void }
const stack: Entry[] = [];
let skip = 0;
let listening = false;
function listen(): void {
  if (listening) return;
  listening = true;
  window.addEventListener('popstate', () => {
    if (skip > 0) { skip -= 1; writeSheet(); if (skip === 0) pushWaiting(); return; }      // a screen's own entry went away: the entry under it may still name the sheet that just closed (hata-44)
    stack.pop()?.handle();
  });
}
const isAloni = (): boolean => !!(history.state as { aloni?: number } | null)?.aloni;
// hata-61: a screen takes its entry in the commit that draws it, but never while a traversal of its own is in flight: `history.back()` lands later, on the entry that was under the leaving screen when it was asked for,
// and an entry pushed in that gap would be left behind it (the sheet then sits on an entry with no state, and Back leaves the app). Such a push waits for the popstate that lands the traversal (or half a second at most).
// A screen that leaves hands its entry back at the end of the commit (a microtask), not at once: a sheet that REPLACES another one in the same commit (a layout effect pushes) takes the entry over and no traversal happens at all.
let leaving = 0;                       // entries released in this commit and not yet taken back
const waiting: Entry[] = [];           // screens drawn while a traversal is in flight: their push is still to come
let waitTimer: ReturnType<typeof setTimeout> | undefined;      // the half-second fallback of the CURRENT wait: cleared when that wait is pushed, so an old deadline never pushes a later wait early
function pushWaiting(): void {
  if (waitTimer !== undefined) { clearTimeout(waitTimer); waitTimer = undefined; }
  for (const e of waiting.splice(0)) { const go = e.waiting; e.waiting = undefined; go?.(); }
}
function settleLeaving(): void {
  while (leaving > 0) { leaving -= 1; if (isAloni()) { skip += 1; history.back(); } }
}
/** A screen removes its own entry (it is leaving by itself): the Back this causes must not close anything else. */
function leave(entry: Entry): void {
  const at = stack.lastIndexOf(entry);
  if (at >= 0) stack.splice(at, 1);
  if (entry.waiting) { entry.waiting = undefined; waiting.splice(waiting.indexOf(entry), 1); if (waiting.length === 0 && waitTimer !== undefined) { clearTimeout(waitTimer); waitTimer = undefined; } return; }      // it never got its entry: nothing to take back
  leaving += 1;
  if (leaving === 1) queueMicrotask(settleLeaving);
}
/** A screen is drawn: it takes the entry of one that left in this commit, or waits for a traversal in flight, or pushes its own. */
function take(entry: Entry, isSheet: boolean): void {
  if (leaving > 0) { leaving -= 1; return; }
  if (skip === 0) { pushEntry(isSheet); return; }
  entry.waiting = () => pushEntry(isSheet);
  waiting.push(entry);
  if (waiting.length === 1) waitTimer = setTimeout(pushWaiting, 500);
}

export function useBack(active: boolean, close: () => void, askIfDirty = false, isSheet = false): void {
  const pushed = useRef(false);
  const closeRef = useRef(close); closeRef.current = close;
  const dirtyRef = useRef(askIfDirty); dirtyRef.current = askIfDirty;
  const entry = useRef<Entry>({ handle: () => undefined });
  entry.current.handle = () => {
    if (!pushed.current) return;
    if (dirtyRef.current && dirty.value) {
      history.pushState({ aloni: 1 }, '', location.href);        // stay for now: the entry goes back on, and the question is asked
      stack.push(entry.current);
      leaveAsk.value = { stay: () => { leaveAsk.value = undefined; }, go: () => { leaveAsk.value = undefined; pushed.current = false; closeRef.current(); leave(entry.current); } };
      return;
    }
    pushed.current = false; closeRef.current();
  };
  useLayoutEffect(() => {      // hata-61: the entry is pushed in the commit that draws the screen, not after the paint: a Back or a reload in that gap would leave the app's entries or lose the sheet's address
    listen();
    if (active && !pushed.current) { take(entry.current, isSheet); pushed.current = true; stack.push(entry.current); }
    if (!active && pushed.current) { pushed.current = false; leave(entry.current); }
  }, [active]);
  useEffect(() => () => {      // the screen goes away (another tab, another farm): its history entry and a pending question go with it
    leaveAsk.value = undefined;
    if (pushed.current) { pushed.current = false; leave(entry.current); }
  }, []);
  useLayoutEffect(() => {      // lp-13: in the commit that draws the form (before any tap can follow), the tap that OPENED it (the «+», a menu row, a button) is cleared: it is not something unsaved. A form asks only after something is chosen or typed in it, and a choice made after the draw is never wiped
    if (active && askIfDirty) dirty.value = false;
  }, [active && askIfDirty]);
  useEffect(() => {
    if (!(active && askIfDirty)) return undefined;
    guarding.value += 1;
    return () => { guarding.value -= 1; };
  }, [active, askIfDirty]);
  const first = useRef(true);
  useEffect(() => {      // the active tab was tapped again: back to the tab's root
    if (first.current) { first.current = false; return; }
    if (pushed.current) { pushed.current = false; closeRef.current(); leave(entry.current); }
  }, [tabReset.value]);
}
