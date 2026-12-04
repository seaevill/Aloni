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

/** The rows of one object store, read straight from IndexedDB. */
export const rowsOf = <T = Record<string, unknown>>(page: Page, store: string): Promise<T[]> => page.evaluate((s) => new Promise<T[]>((res) => { const r = indexedDB.open('aloni'); r.onsuccess = () => { const q = r.result.transaction(s).objectStore(s).getAll(); q.onsuccess = () => res(q.result as T[]); }; }), store);
