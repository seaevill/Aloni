import type { Page } from '@playwright/test';

// hata-143: the failed-WRITE twin of the failed-read tests (hata-128..142). The browser refuses a write from the TEST side only (the app has no hook): add `REFUSE_WRITE` with `page.addInitScript`, then
// switch it on after the Demo / farm is loaded with `refuseWrite(page, { store: 'job_spray' })`. ONLY puts and adds into that object store are refused (and, for `settings`, only the keys that start with `keyPrefix`);
// every read and every other write stays open, so the app does not fall into the start-up failure. `refuseWrite(page, undefined)` switches it off again.
export interface Refusal { store: string; keyPrefix?: string }
export const REFUSE_WRITE = `(() => {
  for (const m of ['put', 'add']) {
    const orig = IDBObjectStore.prototype[m];
    IDBObjectStore.prototype[m] = function (value) {
      let spec = null; try { spec = JSON.parse(sessionStorage.getItem('__refuseWrite') || 'null'); } catch (e) { spec = null; }
      if (spec && this.name === spec.store && (spec.keyPrefix === undefined || (value && typeof value.key === 'string' && value.key.startsWith(spec.keyPrefix)))) throw new DOMException('write refused by the test', 'UnknownError');
      return orig.apply(this, arguments);
    };
  }
})();`;
export const refuseWrite = (page: Page, spec: Refusal | undefined): Promise<void> => page.evaluate((s) => (s ? sessionStorage.setItem('__refuseWrite', JSON.stringify(s)) : sessionStorage.removeItem('__refuseWrite')), spec);

/** The rows of one object store, read straight from IndexedDB. The connection is CLOSED again after the read (hata-143l part 3): an open one blocks a real `indexedDB.deleteDatabase` (the wipe), which then waits for «the other tabs» for ever. */
export const rowsOf = <T = Record<string, unknown>>(page: Page, store: string): Promise<T[]> => page.evaluate((s) => new Promise<T[]>((res) => { const r = indexedDB.open('aloni'); r.onsuccess = () => { const q = r.result.transaction(s).objectStore(s).getAll(); q.onsuccess = () => { r.result.close(); res(q.result as T[]); }; }; }), store);

// hata-143k part 2: a write that LANDS and a read that is refused right after it. `REFUSE_READ_AFTER_WRITE` (init script) + `armReadAfterWrite(page, { store, keyPrefix })`: the next put of a row whose key starts with `keyPrefix` is stored as usual;
// the first `get` of that same key after it is refused (once). `readAfterWriteState` says how far it got: 'armed' (nothing yet), 'landed' (the write is in) or 'refused' (the read was refused). Test side only; the app has no hook.
export const REFUSE_READ_AFTER_WRITE = `(() => {
  const spec = () => { try { return JSON.parse(sessionStorage.getItem('__readAfterWrite') || 'null'); } catch (e) { return null; } };
  const set = (s) => sessionStorage.setItem('__readAfterWrite', JSON.stringify(s));
  const match = (s, store, key) => s && store.name === s.store && typeof key === 'string' && key.startsWith(s.keyPrefix);
  const put = IDBObjectStore.prototype.put;
  IDBObjectStore.prototype.put = function (value) { const s = spec(); const r = put.apply(this, arguments); if (s && s.state === 'armed' && match(s, this, value && value.key)) set({ ...s, state: 'landed' }); return r; };
  const get = IDBObjectStore.prototype.get;
  IDBObjectStore.prototype.get = function (key) { const s = spec(); if (s && s.state === 'landed' && match(s, this, key)) { set({ ...s, state: 'refused' }); throw new DOMException('read refused by the test', 'UnknownError'); } return get.apply(this, arguments); };
})();`;
export const armReadAfterWrite = (page: Page, spec: { store: string; keyPrefix: string }): Promise<void> => page.evaluate((s) => sessionStorage.setItem('__readAfterWrite', JSON.stringify({ ...s, state: 'armed' })), spec);
export const readAfterWriteState = (page: Page): Promise<string> => page.evaluate(() => { try { return JSON.parse(sessionStorage.getItem('__readAfterWrite') || 'null')?.state ?? 'off'; } catch { return 'off'; } });

// hata-149: the READ twin for ONE settings key. `REFUSE_READ_KEY` (init script) + `refuseReadKey(page, 'business')`: every `get` of that key from the `settings` store is refused (until `refuseReadKey(page, undefined)`);
// every other read and every write stays open, so the app does not fall into the start-up failure (hata-139). Test side only; the app has no hook.
export const REFUSE_READ_KEY = `(() => {
  const get = IDBObjectStore.prototype.get;
  IDBObjectStore.prototype.get = function (key) { if (this.name === 'settings' && key === sessionStorage.getItem('__refuseReadKey')) throw new DOMException('read refused by the test', 'UnknownError'); return get.apply(this, arguments); };
})();`;
export const refuseReadKey = (page: Page, key: string | undefined): Promise<void> => page.evaluate((k) => (k ? sessionStorage.setItem('__refuseReadKey', k) : sessionStorage.removeItem('__refuseReadKey')), key);
