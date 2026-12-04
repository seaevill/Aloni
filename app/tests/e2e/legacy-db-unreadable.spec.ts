import { expect, test, type Page } from '@playwright/test';
import { fixClock } from './helpers/clock';
import { iphone } from './helpers/iphone';

// hata-141 (follow-up of hata-139): the very old `aloni-farm` database (the first builds) is only carried over and tidied at start-up; the app does NOT need it to know which farm is open.
// When it cannot be opened, the app must still start normally on the farm it knows, and the old database must be left exactly as it was (nothing deleted) so the next start tries again.
// Like hata-128..139 the browser refuses it from the TEST side only (the app has no hook): opening `aloni-farm` and every read of its stores throws. Not a retry loop: «Δοκιμή ξανά» must not be needed.
test.describe.configure({ retries: 0 });   // a resilience test is never retried
test.use({ viewport: { width: 375, height: 812 }, serviceWorkers: 'block' });

const LEGACY = 'aloni-farm';
const BREAK = `(() => {
  const refuse = () => sessionStorage.getItem('__breakLegacy') === '1';
  const open = IDBFactory.prototype.open;
  IDBFactory.prototype.open = function (name, ...a) { if (refuse() && name === ${JSON.stringify(LEGACY)}) throw new DOMException('open refused by the test', 'UnknownError'); return open.call(this, name, ...a); };
  const dbOf = (self) => (self.objectStore ? self.objectStore.transaction.db.name : self.transaction.db.name);
  for (const [proto, names] of [[IDBIndex.prototype, ['getAll', 'openCursor', 'openKeyCursor', 'get', 'count']], [IDBObjectStore.prototype, ['getAll', 'openCursor', 'get', 'count']]]) {
    for (const m of names) { const orig = proto[m]; proto[m] = function (...a) { if (refuse() && dbOf(this) === ${JSON.stringify(LEGACY)}) throw new DOMException('read refused by the test', 'UnknownError'); return orig.apply(this, a); }; }
  }
})();`;

/** The old database as the first builds made it: Dexie version 2 = IndexedDB version 20, stores farms(id) / parcels(uid, farmId) / settings(key). */
async function makeLegacy(page: Page, rows: { parcels: object[]; settings: object[] }): Promise<void> {
  await page.evaluate(({ name, data }) => new Promise<void>((resolve, reject) => {
    const req = indexedDB.open(name, 20);
    req.onupgradeneeded = () => {
      const d = req.result;
      d.createObjectStore('farms', { keyPath: 'id' });
      d.createObjectStore('parcels', { keyPath: 'uid' }).createIndex('farmId', 'farmId');
      d.createObjectStore('settings', { keyPath: 'key' });
    };
    req.onerror = () => reject(req.error);
    req.onsuccess = () => {
      const d = req.result;
      const tx = d.transaction(['parcels', 'settings'], 'readwrite');
      for (const r of data.parcels) tx.objectStore('parcels').put(r);
      for (const r of data.settings) tx.objectStore('settings').put(r);
      tx.oncomplete = () => { d.close(); resolve(); };
      tx.onerror = () => reject(tx.error);
    };
  }), { name: LEGACY, data: rows });
}
/** What the old database still holds (read with the refusal off). `null` = it does not exist. */
const legacyCounts = (page: Page) => page.evaluate((name) => new Promise<{ parcels: number; settings: number } | null>((resolve, reject) => {
  indexedDB.databases().then((all) => {
    if (!all.some((d) => d.name === name)) { resolve(null); return; }
    const req = indexedDB.open(name);
    req.onerror = () => reject(req.error);
    req.onsuccess = () => {
      const d = req.result;
      const tx = d.transaction(['parcels', 'settings'], 'readonly');
      const p = tx.objectStore('parcels').count(); const s = tx.objectStore('settings').count();
      tx.oncomplete = () => { d.close(); resolve({ parcels: p.result, settings: s.result }); };
    };
  }, reject);
}), LEGACY);

/** An app that has started once on its real, empty farm, an old database next to it, then a NEW document that boots with the old database refused. */
async function bootWithBrokenLegacy(page: Page, rows: { parcels: object[]; settings: object[] }): Promise<string[]> {
  await page.addInitScript(BREAK);
  await fixClock(page);
  const errors = await iphone(page);
  await expect(page.locator('nav.tabs')).toBeVisible();
  await makeLegacy(page, rows);
  await page.evaluate(() => sessionStorage.setItem('__breakLegacy', '1'));
  await page.goto('about:blank');   // the OLD document is left first; only what the NEW, booting document does counts
  errors.length = 0;
  await page.goto('/');
  return errors;
}
const REAL = { parcels: [{ uid: 'main:X', farmId: 'main', id: 'X', name: 'Real parcel' }], settings: [{ key: 'controller', value: { name: 'Test Person', address: 'Test 1', phone: '1' } }] };
const DEMO_ONLY = { parcels: [{ uid: 'demo:P1', farmId: 'demo', id: 'P1' }], settings: [{ key: 'controller', value: { name: 'Test Person', address: 'Test 1', phone: '1' } }] };

test('an old database holding real rows cannot be opened: the app still starts normally (no error band) and the old rows are untouched', async ({ page }) => {
  const errors = await bootWithBrokenLegacy(page, REAL);
  await expect(page.locator('nav.tabs'), 'the app is open on its farm').toBeVisible();
  await expect(page.getByTestId('error-state'), 'no error band for a database the app does not need').toHaveCount(0);
  await page.evaluate(() => sessionStorage.removeItem('__breakLegacy'));
  expect(await legacyCounts(page), 'nothing of the old database was deleted').toEqual({ parcels: 1, settings: 1 });
  expect(errors.filter((e) => !/refused by the test/.test(e)), 'no uncaught page error').toEqual([]);
});

test('an old database that would be deleted (demo rows only) but cannot be opened is NOT deleted, and the next start (readable) carries it over and tidies it', async ({ page }) => {
  await bootWithBrokenLegacy(page, DEMO_ONLY);
  await expect(page.locator('nav.tabs')).toBeVisible();
  await expect(page.getByTestId('error-state')).toHaveCount(0);
  await page.evaluate(() => sessionStorage.removeItem('__breakLegacy'));
  expect(await legacyCounts(page), 'a failed attempt leaves the old database as it was').toEqual({ parcels: 1, settings: 1 });
  await page.reload();
  await expect(page.locator('nav.tabs')).toBeVisible();
  await expect.poll(() => legacyCounts(page), 'the next start tries again and finishes').toBeNull();
});
