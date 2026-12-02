import { expect, test, type Page } from '@playwright/test';
import { goTab } from './helpers/tabs';
import { settleHistory } from './helpers/sheet';

// 2026-12-02 incident: a phone whose service worker cached index.html under /assets/index-*.js never booted again (only the logo, every reload served from the poisoned cache).
// Here that exact state is built in the real browser (the precache entries of the entry script are overwritten with an HTML 200, as the SPA fallback did), then the
// boot watchdog must show its one sentence and «Επιδιόρθωση», and the repair must boot the app again WITHOUT touching a single stored record.

const dump = (page: Page) => page.evaluate(() => new Promise<string>((done, fail) => {
  const open = indexedDB.open('aloni');
  open.onerror = () => fail(String(open.error));
  open.onsuccess = () => {
    const db = open.result; const names = [...db.objectStoreNames];
    const tx = db.transaction(names, 'readonly'); const out: Record<string, unknown> = { version: db.version };
    names.forEach((n) => { tx.objectStore(n).getAll().onsuccess = (e) => { out[n] = (e.target as IDBRequest).result; }; });
    tx.oncomplete = () => { db.close(); done(JSON.stringify(out)); };
  };
}));

test('a poisoned service-worker cache: the watchdog offers «Επιδιόρθωση», the repair boots the app and keeps every record byte for byte', async ({ page }) => {
  await page.goto('/');
  await goTab(page, 'parcels');
  await page.getByTestId('empty-state').locator('button').click();                    // a real-farm record
  await page.locator('main input.input').nth(0).fill('Κάτω Κάμπος'); await page.locator('main input.input').nth(1).fill('0,5');
  await page.getByTestId('parcel-save').click();
  await expect(page.getByTestId('parcel-save')).toBeHidden();
  await settleHistory(page);
  await expect(page.getByTestId('parcel-open')).toHaveCount(1);
  await page.evaluate(async () => { await navigator.serviceWorker.ready; });
  await page.evaluate(() => new Promise<void>((done, fail) => {                    // an unsent outbox op
    const open = indexedDB.open('aloni'); open.onerror = () => fail();
    open.onsuccess = () => { const tx = open.result.transaction('outbox', 'readwrite'); tx.objectStore('outbox').put({ op_id: 'op-keep-1', farm_id: 'f', table: 'parcels', row_id: 'p', op: 'insert', row: { id: 'p', name: 'Unsent' }, device_id: 'd', actor_id: 'a', at: '2026-12-02T08:00:00Z', status: 'pending', seq: 7 }); tx.oncomplete = () => { open.result.close(); done(); }; };
  }));
  const before = await dump(page);
  expect(before).toContain('op-keep-1'); expect(before).toContain('Κάτω Κάμπος');

  // the poison: HTML with status 200 stored under the entry script, in the service worker's own cache
  const poisoned = await page.evaluate(async () => {
    let n = 0;
    for (const name of await caches.keys()) {
      const cache = await caches.open(name);
      for (const req of await cache.keys()) if (/\/assets\/index-[^/]*\.js$/.test(new URL(req.url).pathname)) { await cache.put(req, new Response('<!doctype html><html><body></body></html>', { status: 200, headers: { 'content-type': 'text/html' } })); n++; }
    }
    return n;
  });
  expect(poisoned).toBeGreaterThan(0);

  await page.reload();
  await expect(page.locator('#app > .splash')).toBeVisible();                           // stuck on the logo, as on the phone
  await page.waitForTimeout(3000);
  await expect(page.locator('#app > .splash')).toBeVisible();
  await expect(page.locator('nav.tabs')).toHaveCount(0);

  const repair = page.getByRole('button', { name: 'Επιδιόρθωση' });                     // the watchdog (about 10 s)
  await expect(repair).toBeVisible({ timeout: 15_000 });
  await expect(page.locator('#app')).toContainText('δεν ξεκίνησε');
  await repair.click();
  await expect(page.locator('nav.tabs')).toBeVisible({ timeout: 20_000 });              // the app boots again
  await goTab(page, 'parcels');
  await expect(page.getByTestId('parcel-open')).toHaveCount(1);
  const after = await dump(page);
  expect(after).toBe(before);                                                         // every record, the outbox op included: identical
});

test('the database never answers: after about 8 s the boot-error screen replaces the logo', async ({ page }) => {
  await page.addInitScript(() => { const open = IDBFactory.prototype.open; IDBFactory.prototype.open = function (name: string, ...rest: unknown[]) { return name === 'aloni' ? ({} as IDBOpenDBRequest) : open.call(this, name, ...(rest as [number])); }; });
  await page.goto('/');
  await expect(page.locator('#app > .splash')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Επιδιόρθωση' })).toBeVisible({ timeout: 12_000 });
});
