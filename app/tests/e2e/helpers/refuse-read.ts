import type { Page } from '@playwright/test';

// hata-143n (hata-143h, rebuilt): the READ twin of refuse-write.ts, to get a PARTIAL success from the test side only (no app hook): the write goes through, then the read-back that follows it is refused.
// Add `REFUSE_READ` with `page.addInitScript`, switch it on with `refuseRead(page, { store: 'customers' })` right before the tap, off again with `refuseRead(page, undefined)`. Every read of that object store (get, getAll, cursors,
// count, and the same calls through an index) throws; for `settings`, `keyPrefix` limits it to the keys that start with it (a `get` by key). Writes and every other store stay open.
// `afterWrite` makes it DETERMINISTIC (no counting of reads, so no other screen's read can use it up): reads of the matching key are let through until a put/add of a matching key has landed, and every read after that is refused.
// The read INSIDE a write comes before its put, so it always passes; the read-back after it always fails, whichever screen asks and however often.
export interface ReadRefusal { store: string; keyPrefix?: string; afterWrite?: boolean }
export const REFUSE_READ = `(() => {
  let lastRaw = null; let landed = false;
  const spec = () => { const raw = sessionStorage.getItem('__refuseRead'); if (raw !== lastRaw) { lastRaw = raw; landed = false; } try { return JSON.parse(raw || 'null'); } catch (e) { return null; } };
  const hit = (s, store, key) => s && store === s.store && (s.keyPrefix === undefined || (typeof key === 'string' && key.startsWith(s.keyPrefix)));
  for (const m of ['put', 'add']) {
    const orig = IDBObjectStore.prototype[m];
    IDBObjectStore.prototype[m] = function (value) { const s = spec(); if (s && s.afterWrite && hit(s, this.name, value && value.key)) landed = true; return orig.apply(this, arguments); };
  }
  const wrap = (proto, names, storeOf) => { for (const m of names) {
    const orig = proto[m];
    proto[m] = function (key) { const s = spec(); if (hit(s, storeOf(this), key) && (!s.afterWrite || landed)) throw new DOMException('read refused by the test', 'UnknownError'); return orig.apply(this, arguments); };
  } };
  const names = ['get', 'getAll', 'getAllKeys', 'getKey', 'openCursor', 'openKeyCursor', 'count'];
  wrap(IDBObjectStore.prototype, names, (o) => o.name);
  wrap(IDBIndex.prototype, names, (o) => o.objectStore.name);
})();`;
export const refuseRead = (page: Page, spec: ReadRefusal | undefined): Promise<void> => page.evaluate((s) => (s ? sessionStorage.setItem('__refuseRead', JSON.stringify(s)) : sessionStorage.removeItem('__refuseRead')), spec);
/** The page errors an injected refusal can leave behind, as each browser prints them (Chromium «UnknownError: r», the first letter of the message, which is how Playwright prints a rejected DOMException there; WebKit «Unhandled Promise Rejection: UnknownError: read refused by the test»). Anything else is a real error. */
export const isInjectedRefusal = (e: string): boolean => /^(Unhandled Promise Rejection: )?UnknownError: (r|read refused by the test)\b/.test(e);
