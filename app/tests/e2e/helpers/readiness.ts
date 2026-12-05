import { expect, type Page } from '@playwright/test';

// hata-149c (#1144 SHOULD 2): «the owner confirmed 0037», written straight into the phone's database, but only AFTER the app has made it.
// page.goto resolves at `load`; the app opens its Dexie database a moment later. Under load a bare indexedDB.open('aloni') got there first: it created an EMPTY version 1 (no stores), `transaction('settings')` threw inside onsuccess (a throw nobody sees),
// the promise never settled (30 s) and the test's open connection, never closed, held back the app's own upgrade to the real version. Waiting for the app's version (> 1) removes the race; a failure now rejects instead of hanging.
export async function confirmMigration0037(page: Page): Promise<void> {
  await expect.poll(() => page.evaluate(async () => (await indexedDB.databases()).some((d) => d.name === 'aloni' && (d.version ?? 0) > 1)), { message: 'the app has created its own database (not an empty version 1)' }).toBe(true);
  await page.evaluate(() => new Promise<void>((ok, fail) => {
    const r = indexedDB.open('aloni');
    r.onerror = () => fail(r.error); r.onblocked = () => fail(new Error('blocked'));
    r.onsuccess = () => { const db = r.result; try { const tx = db.transaction('settings', 'readwrite'); tx.objectStore('settings').put({ key: 'readiness', value: { migration: '0037' } }); tx.oncomplete = () => { db.close(); ok(); }; tx.onerror = () => { db.close(); fail(tx.error); }; } catch (e) { db.close(); fail(e); } };
  }));
}
