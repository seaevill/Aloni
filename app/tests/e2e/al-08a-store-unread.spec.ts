import { expect, test, type Page } from '@playwright/test';
import { goTab, openOrders } from './helpers/tabs';

// al-08a (unknown is not 0): «Συγκομιδή στην αποθήκη» reads job_harvest (and plantings, crops) and two settings records: where each harvest went and what was loaded.
// If one of them cannot be read the block and its sheet say «άγνωστο»: no crate number, no «nothing in store», no full store as if nothing had left.
// The browser refuses the read from the test side only (as in hata-137); only the named settings record fails, not the whole settings table.
test.describe.configure({ retries: 0 });
test.use({ viewport: { width: 375, height: 812 }, serviceWorkers: 'block' });

const BREAK = `(() => {
  const orig = {};
  const refuse = (store, arg) => {
    const what = sessionStorage.getItem('__breakRead'); if (!what) return;
    const n = store.name;
    if (what.endsWith(':') ? n === 'settings' && typeof arg === 'string' && arg.startsWith(what) : n === what) throw new DOMException('read refused by the test', 'UnknownError');
  };
  for (const [proto, names] of [[IDBIndex.prototype, ['getAll', 'openCursor', 'openKeyCursor', 'get', 'count']], [IDBObjectStore.prototype, ['getAll', 'openCursor', 'get', 'count']]]) {
    for (const m of names) { const o = proto[m]; proto[m] = function (...a) { refuse(this.objectStore ?? this, a[0]); return o.apply(this, a); }; }
  }
})();`;

async function demoStore(page: Page): Promise<void> {
  await page.addInitScript(BREAK);
  await page.clock.setFixedTime(new Date('2026-11-16T10:00:00Z'));
  await page.goto('/');
  await page.getByTestId('empty-state').locator('button').nth(1).click();
  await expect(page.getByTestId('today-counts')).toBeVisible();
  await openOrders(page, 'store');
  await expect(page.getByTestId('store-row').first()).toBeVisible();        // control: readable = rows with numbers
  await expect(page.getByTestId('store-unknown')).toHaveCount(0);
}
const refuse = (page: Page, what: string): Promise<void> => page.evaluate((w) => sessionStorage.setItem('__breakRead', w), what);

for (const what of ['harvest_dest:', 'store_out:', 'job_harvest', 'plantings', 'crops']) {
  test(`block: «${what}» unreadable -> «άγνωστο», no crate number and not «nothing in store»`, async ({ page }) => {
    await demoStore(page);
    await refuse(page, what);
    await goTab(page, 'today'); await openOrders(page, 'store');
    const block = page.getByTestId('store-stock');
    await expect(block.getByTestId('store-unknown')).toHaveText('άγνωστο');
    await expect(block.getByTestId('store-row')).toHaveCount(0);
    await expect(block.getByTestId('store-none')).toHaveCount(0);
  });
}

for (const what of ['harvest_dest:', 'store_out:', 'job_harvest']) {
  test(`sheet: «${what}» unreadable -> every line says «άγνωστο», none shows a number and the sheet is not empty`, async ({ page }) => {
    await demoStore(page);
    await page.getByTestId('store-row').first().click();
    const sheet = page.getByTestId('store-sheet');
    await expect(sheet.getByTestId('store-split-store')).toContainText(/\d/);        // control
    await refuse(page, what);
    await page.reload();
    for (const id of ['store-split-store', 'store-split-dispatch', 'store-split-unknown']) {
      await expect(sheet.getByTestId(id)).toContainText('άγνωστο');
      await expect(sheet.getByTestId(id)).not.toContainText(/\d/);
    }
  });
}

/** The demo writes where a harvest went on the row itself. A real phone keeps it in settings (and what was loaded too): move the answers there, and load 2 crates of one crop. */
const answersOnPhone = (page: Page): Promise<void> => page.evaluate(() => new Promise<void>((done, fail) => {
  const open = indexedDB.open('aloni');
  open.onerror = () => fail(open.error);
  open.onsuccess = () => {
    const tx = open.result.transaction(['job_harvest', 'plantings', 'crops', 'settings'], 'readwrite');
    tx.onerror = () => fail(tx.error); tx.oncomplete = () => done();
    type R = Record<string, string>;
    // nested callbacks, no promises: the transaction stays open in every engine
    const all = (name: string, ok: (rows: R[]) => void): void => { const q = tx.objectStore(name).getAll(); q.onsuccess = () => ok(q.result as R[]); };
    all('job_harvest', (harvests) => all('plantings', (plantings) => all('crops', (crops) => {
      const dest: Record<string, Record<string, { d: string }>> = {};
      let out: { farm: string; slug: string } | undefined;
      for (const h of harvests) {
        if (!h.destination) continue;
        (dest[h.farm_id!] ??= {})[h.id!] = { d: h.destination === 'store' ? 'store' : 'dispatch' };
        const slug = crops.find((c) => c.id === plantings.find((p) => p.id === h.planting_id)?.crop_id)?.slug;
        if (h.destination === 'store' && slug !== undefined) out ??= { farm: h.farm_id!, slug };
        delete h.destination; tx.objectStore('job_harvest').put(h);
      }
      for (const [farm, value] of Object.entries(dest)) tx.objectStore('settings').put({ key: `harvest_dest:${farm}`, value });
      if (out) tx.objectStore('settings').put({ key: `store_out:${out.farm}`, value: { x: { day: '2026-11-16', client: 'c', slug: out.slug, crates: 2, at: '2026-11-16T09:00:00Z' } } });
    })));
  };
}));

for (const [what, wrong] of [['harvest_dest:', 'store-none'], ['store_out:', 'full store']] as const) {
  test(`answers kept on the phone: «${what}» unreadable -> «άγνωστο», never ${wrong}`, async ({ page }) => {
    await demoStore(page);
    await answersOnPhone(page);
    await page.reload();
    await openOrders(page, 'store');
    const block = page.getByTestId('store-stock');
    await expect(block).toContainText('φορτώθηκαν 2');                        // control: both records are read
    await refuse(page, what);
    await goTab(page, 'today'); await openOrders(page, 'store');
    await expect(block.getByTestId('store-unknown')).toHaveText('άγνωστο');
    await expect(block.getByTestId('store-row')).toHaveCount(0);
    await expect(block.getByTestId('store-none')).toHaveCount(0);
  });
}
