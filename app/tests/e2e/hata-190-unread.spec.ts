import { expect, test, type Page } from '@playwright/test';
import { openOrders } from './helpers/tabs';
import { openWho } from './helpers/who';

// hata-190 (unknown is not 0; follows al-08a): the loads line and board, the crop sheet, the orders tab, the harvest history and «what happened today» also read records kept on the phone: the Κλούβες orders, where each harvest went,
// what was loaded. If such a read is refused the screen says «άγνωστο»: not a number, not «nothing», not an older answer. The browser refuses the read from the test side only (as in al-08a).
test.describe.configure({ retries: 0 });
test.use({ viewport: { width: 375, height: 812 }, serviceWorkers: 'block' });

const BREAK = `(() => {
  const o = IDBObjectStore.prototype.get;
  IDBObjectStore.prototype.get = function (...a) {
    const what = sessionStorage.getItem('__breakRead');
    if (what && this.name === 'settings' && typeof a[0] === 'string' && a[0].startsWith(what)) throw new DOMException('read refused by the test', 'UnknownError');
    return o.apply(this, a);
  };
})();`;

async function demo(page: Page): Promise<void> {
  await page.addInitScript(BREAK);
  await page.clock.setFixedTime(new Date('2026-11-16T10:00:00Z'));
  await page.goto('/');
  await page.getByTestId('empty-state').locator('button').nth(1).click();
  await expect(page.getByTestId('today-counts')).toBeVisible();
}
const refuse = (page: Page, what: string): Promise<void> => page.evaluate((w) => sessionStorage.setItem('__breakRead', w), what);

/** A real phone keeps where a harvest went in settings, not on the row: move the Demo's answers there, and write one harvest of today (12 crates, «store»). */
const answersOnPhone = (page: Page): Promise<void> => page.evaluate(() => new Promise<void>((done, fail) => {
  const open = indexedDB.open('aloni');
  open.onerror = () => fail(open.error);
  open.onsuccess = () => {
    const tx = open.result.transaction(['job_harvest', 'plantings', 'crops', 'settings'], 'readwrite');
    tx.onerror = () => fail(tx.error); tx.oncomplete = () => done();
    type R = Record<string, string>;
    const all = (name: string, ok: (rows: R[]) => void): void => { const q = tx.objectStore(name).getAll(); q.onsuccess = () => ok(q.result as R[]); };
    all('job_harvest', (harvests) => all('plantings', (plantings) => all('crops', (crops) => {
      const dest: Record<string, Record<string, { d: string }>> = {};
      for (const h of harvests) {
        if (!h.destination) continue;
        (dest[h.farm_id!] ??= {})[h.id!] = { d: h.destination === 'store' ? 'store' : 'dispatch' };
        delete h.destination; tx.objectStore('job_harvest').put(h);
      }
      const p = plantings.find((x) => crops.find((c) => c.id === x.crop_id)?.slug === 'spinach')!;
      tx.objectStore('job_harvest').put({ id: 'h-190', farm_id: p.farm_id!, planting_id: p.id!, harvested_at: '2026-11-16T07:00:00Z', crates_str: '12', created_at: '2026-11-16T07:00:00Z' });
      (dest[p.farm_id!] ??= {})['h-190'] = { d: 'store' };
      for (const [farm, value] of Object.entries(dest)) tx.objectStore('settings').put({ key: `harvest_dest:${farm}`, value });
    })));
  };
}));

const openBoard = async (page: Page): Promise<void> => { await page.getByTestId('loads-line').click(); await expect(page.getByTestId('tomorrow-row').first()).toBeVisible(); };
/** The crop sheet reads when it is mounted (its address is not kept over a reload): the read is refused while the board is open, then the crop is tapped. */
const crop = (page: Page) => page.getByTestId('tomorrow-open').filter({ hasText: 'Σπανάκι' });
const STORE_NUMBER = /στην αποθήκη: \d/;

test('loads line and board: orders unreadable -> «άγνωστο», not an empty place, not «no import», not «no orders»', async ({ page }) => {
  await demo(page);
  await expect(page.getByTestId('loads-line')).toContainText(/\d/);        // control
  await refuse(page, 'klouves_orders:');
  await page.reload();
  const line = page.getByTestId('loads-line');
  await expect(line).toContainText('άγνωστο');
  await expect(line).not.toContainText(/\d/);
  await line.click();
  const sheet = page.getByTestId('sheet-loads');
  await expect(sheet).toContainText('άγνωστο');
  await expect(sheet.getByTestId('tomorrow-row')).toHaveCount(0);
  await expect(sheet.getByTestId('tomorrow-none')).toHaveCount(0);
  await expect(sheet.getByTestId('tomorrow-noimport-sheet')).toHaveCount(0);
});

for (const what of ['harvest_dest:', 'store_out:']) {
  test(`loads board: «${what}» unreadable -> the store is «άγνωστο» on every row, not an empty sheet`, async ({ page }) => {
    await demo(page);
    await openBoard(page);
    await expect(page.getByTestId('sheet-loads')).toContainText(STORE_NUMBER);        // control
    await refuse(page, what);
    await page.reload();
    const sheet = page.getByTestId('sheet-loads');
    await expect(sheet.getByTestId('tomorrow-facts').first()).toContainText('στην αποθήκη: άγνωστο');
    await expect(sheet).not.toContainText(STORE_NUMBER);
  });

  test(`crop sheet: «${what}» unreadable -> the store is «άγνωστο», customers stay`, async ({ page }) => {
    await demo(page);
    await openBoard(page);
    await refuse(page, what);
    await crop(page).click();
    const sheet = page.getByTestId('tomorrow-sheet');
    await expect(sheet.getByTestId('tomorrow-store')).toContainText('άγνωστο');
    await expect(sheet.getByTestId('tomorrow-store')).not.toContainText(/\d/);
    await expect(sheet.getByTestId('tomorrow-facts')).toContainText('στην αποθήκη: άγνωστο');
    await expect(sheet.getByTestId('tomorrow-customer').first()).toBeVisible();
    if (what === 'store_out:') await expect(sheet.getByTestId('tomorrow-loaded').first()).toBeDisabled();   // whether it was loaded is not known
  });
}

test('crop sheet: orders unreadable -> «άγνωστο», not an empty sheet and nothing to copy', async ({ page }) => {
  await demo(page);
  await openBoard(page);
  await refuse(page, 'klouves_orders:');
  await crop(page).click();
  const sheet = page.getByTestId('tomorrow-sheet');
  await expect(sheet.getByTestId('tomorrow-facts')).toContainText('Παραγγέλθηκαν άγνωστο');
  await expect(sheet.getByTestId('tomorrow-customer')).toHaveCount(0);
  await expect(sheet.getByTestId('tomorrow-copy')).toHaveCount(0);
});

test('crop sheet: a LATER read of the orders is refused -> the older customers are not left on screen', async ({ page }) => {
  await demo(page);
  await openBoard(page);
  await crop(page).click();
  const sheet = page.getByTestId('tomorrow-sheet');
  await expect(sheet.getByTestId('tomorrow-facts')).toContainText(STORE_NUMBER);        // control: readable = numbers
  await refuse(page, 'klouves_orders:');
  await sheet.getByTestId('tomorrow-loaded').first().click();       // a save: the data is read again
  await expect(sheet.getByTestId('tomorrow-facts')).toContainText('Παραγγέλθηκαν άγνωστο');
  await expect(sheet.getByTestId('tomorrow-customer')).toHaveCount(0);
});

test('orders tab: orders unreadable -> «άγνωστο», not «no orders imported»', async ({ page }) => {
  await demo(page);
  await openOrders(page, 'klouves');
  await expect(page.getByTestId('orders-map')).toBeVisible();        // control
  await refuse(page, 'klouves_orders:');
  await page.reload();
  await openOrders(page, 'klouves');
  await expect(page.getByTestId('orders-unknown')).toHaveText('άγνωστο');
  await expect(page.getByTestId('orders-empty')).toHaveCount(0);
  await expect(page.getByTestId('orders-none')).toHaveCount(0);
});

test('harvest history: where it went unreadable -> «άγνωστο», not «old record» and not «no harvest» for the store', async ({ page }) => {
  await demo(page);
  await answersOnPhone(page);
  await page.reload();
  const openSpinach = async (): Promise<void> => { await page.getByTestId('history-open').click(); await page.getByTestId('harvest-breakdown-open').filter({ hasText: 'Σπανάκι' }).first().click(); };
  await openSpinach();
  await expect(page.getByTestId('harvest-destination')).toHaveText('Αποθήκη');        // control
  await refuse(page, 'harvest_dest:');
  await page.reload();
  if (await page.getByTestId('harvest-breakdown').count() === 0) await openSpinach();
  await expect(page.getByTestId('harvest-destination')).toHaveText('άγνωστο');
  const history = page.getByTestId('harvest-crop-history');
  await expect(history).not.toContainText('παλιά καταγραφή');
  await expect(history).not.toContainText('Δεν υπάρχουν συγκομιδές');
  await expect(history.getByTestId('harvest-destination-total')).toHaveCount(0);
});

test('Σήμερα, «what happened today»: where it went unreadable -> the records stay, with «άγνωστο»', async ({ page }) => {
  await demo(page);
  await answersOnPhone(page);
  await page.reload();
  await openWho(page);
  const row = page.getByTestId('today-done-row').filter({ hasText: 'Συγκομιδή' });
  await expect(row).toContainText('Αποθήκη');        // control
  await refuse(page, 'harvest_dest:');
  await page.reload();
  const who = page.getByTestId('today-who');
  await expect(who.getByTestId('what-happened')).toContainText('άγνωστο');
  await openWho(page);
  await expect(row).toContainText('άγνωστο');
  await expect(who).not.toContainText('παλιά καταγραφή');
  await expect(who.locator('[data-sentence="store"], [data-sentence="dest-unknown"]')).toHaveCount(0);
  await row.click();
  const sheet = page.getByTestId('done-sheet');
  await expect(sheet).toContainText('άγνωστο');
  await expect(sheet).not.toContainText('παλιά καταγραφή');
});
