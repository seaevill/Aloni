import type { Page } from '@playwright/test';

// hata-143h: the READ twin of refuse-write.ts, to get a PARTIAL success from the test side only (no app hook): the write goes through, then the read-back that follows it is refused.
// Add `REFUSE_READ` with `page.addInitScript`, switch it on with `refuseRead(page, { store: 'customers' })` right before the tap, off again with `refuseRead(page, undefined)`. Every read of that object store (get, getAll, cursors, count, and
// the same calls through an index) throws; for `settings`, `keyPrefix` limits it to the keys that start with it (a `get` by key). Writes and every other store stay open.
export interface ReadRefusal { store: string; keyPrefix?: string; skip?: number }   // `skip`: let the first N matching reads through (the read INSIDE the write), refuse every later one (the read-back)
export const REFUSE_READ = `(() => {
  let lastRaw = null; let seen = 0;
  const spec = () => { try { return JSON.parse(sessionStorage.getItem('__refuseRead') || 'null'); } catch (e) { return null; } };
  const wrap = (proto, names, storeOf) => { for (const m of names) {
    const orig = proto[m];
    proto[m] = function (key) {
      const s = spec();
      const raw = sessionStorage.getItem('__refuseRead'); if (raw !== lastRaw) { lastRaw = raw; seen = 0; }
      if (s && storeOf(this) === s.store && (s.keyPrefix === undefined || (typeof key === 'string' && key.startsWith(s.keyPrefix))) && ++seen > (s.skip ?? 0)) throw new DOMException('read refused by the test', 'UnknownError');
      return orig.apply(this, arguments);
    };
  } };
  const names = ['get', 'getAll', 'getAllKeys', 'getKey', 'openCursor', 'openKeyCursor', 'count'];
  wrap(IDBObjectStore.prototype, names, (o) => o.name);
  wrap(IDBIndex.prototype, names, (o) => o.objectStore.name);
})();`;
export const refuseRead = (page: Page, spec: ReadRefusal | undefined): Promise<void> => page.evaluate((s) => (s ? sessionStorage.setItem('__refuseRead', JSON.stringify(s)) : sessionStorage.removeItem('__refuseRead')), spec);
