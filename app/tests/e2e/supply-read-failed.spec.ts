import { expect, test, type Page } from '@playwright/test';
import { athensDateTime, DAY_MS, TEST_NOW } from '../helpers/clock';
import { fixClock } from './helpers/clock';
import { iphone } from './helpers/iphone';
import { goTab, openOrders, openSettings, showOrdersSection } from './helpers/tabs';
import { loadDemoAndSettle } from './helpers/demo';

// hata-129 (safety rule 1, QA P0-2): the supply numbers (crates that can be cut now) were drawn from `rows ?? []`. When the phone could not READ the spray rows, a planting sprayed yesterday looked
// «free» and was counted as supply. Like hata-128 this makes the browser refuse every read of ONE table, from the test side only (the app has no hook), and asks for «άγνωστο» instead of a number.
test.describe.configure({ retries: 0 });   // a safety test is never retried
test.use({ viewport: { width: 375, height: 812 }, serviceWorkers: 'block' });

const BREAK = (table: string) => `(() => {
  const bad = (self) => { const n = (self.objectStore ? self.objectStore.name : self.name); if (window.__breakRead && n === ${JSON.stringify(table)}) throw new DOMException('read refused by the test', 'UnknownError'); };
  for (const [proto, names] of [[IDBIndex.prototype, ['getAll', 'openCursor', 'openKeyCursor', 'get', 'count']], [IDBObjectStore.prototype, ['getAll', 'openCursor', 'get', 'count']]]) {
    for (const m of names) { const orig = proto[m]; proto[m] = function (...a) { bad(this); return orig.apply(this, a); }; }
  }
})();`;
const tomorrow = athensDateTime(Date.parse(TEST_NOW) + DAY_MS).slice(0, 10);
const data = { 'klv.db.cfg': { products: [{ id: 'sp', name: 'Σπανάκι' }, { id: 'ro', name: 'Ρόκα' }], clients: [{ id: 'c1', name: 'Λαϊκή Νίκαιας' }] }, [`klv.db.day.${tomorrow}`]: { orders: { c1: { sp: 6, ro: 4.5 } } } };
const FILE = { name: 'k.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify({ app: 'klouves', at: TEST_NOW, data })) };

async function ordersTab(page: Page, table: string): Promise<void> {
  await page.addInitScript(BREAK(table));
  await fixClock(page); await iphone(page); await openSettings(page);
  await loadDemoAndSettle(page, 'demo-season-load');
  await openOrders(page, 'klouves');
  await page.getByTestId('orders-file').setInputFiles(FILE);
  await showOrdersSection(page, 'loads');
  await expect(page.getByTestId('tomorrow-row').first()).toBeVisible();
}
const remount = async (page: Page): Promise<void> => { await goTab(page, 'today'); await openOrders(page, 'klouves'); await expect(page.getByTestId('orders-spinach-free')).toBeVisible(); };

for (const table of ['job_spray', 'job_plantings', 'label_uses']) {
  test(`Παραγγελίες: an unreadable ${table} table makes the supply «άγνωστο», never a count or «ready»`, async ({ page }) => {
    await ordersTab(page, table);
    await showOrdersSection(page, 'klouves');
    await expect(page.getByTestId('orders-spinach-free')).not.toContainText('άγνωστο');   // control: readable tables give a number
    await page.evaluate(() => { (window as unknown as { __breakRead: boolean }).__breakRead = true; });
    await remount(page);
    await expect(page.getByTestId('orders-spinach-free')).toContainText('άγνωστο');      // the per-crop card (main drew a number here)
    await expect(page.getByTestId('orders-spinach-free')).not.toContainText(/Έτοιμες για κοπή: [0-9]/);
    await showOrdersSection(page, 'loads');
    const rows = page.getByTestId('tomorrow-row');
    await expect(rows.first()).toBeVisible();   // hata-132: count only once the board rows are drawn
    const n = await rows.count();
    expect(n, 'the board is drawn («unknown» is an answer, not a blank screen)').toBeGreaterThan(0);
    for (let i = 0; i < n; i += 1) {
      await expect(rows.nth(i).getByTestId('tomorrow-supply'), 'board row ' + i).toContainText('άγνωστο');
      await expect(rows.nth(i).getByTestId('tomorrow-supply'), 'board row ' + i).not.toContainText(/Έτοιμες φυτεύσεις: [1-9]/);
    }
    await expect(page.getByTestId('loads-nocut')).toBeVisible();      // «Δεν κόβονται: …»: nothing is said to be cuttable
  });
}

test('Σήμερα: the loads line opens the same board, and with job_spray unreadable it says «άγνωστο» as well (the three places agree)', async ({ page }) => {
  await ordersTab(page, 'job_spray');
  await page.evaluate(() => { (window as unknown as { __breakRead: boolean }).__breakRead = true; });
  await goTab(page, 'today');
  await expect(page.getByTestId('loads-line')).toBeVisible();
  await page.getByTestId('loads-line').click();
  const rows = page.getByTestId('sheet-loads').getByTestId('tomorrow-row');
  await expect(rows.first()).toBeVisible();
  for (let i = 0; i < await rows.count(); i += 1) await expect(rows.nth(i).getByTestId('tomorrow-supply'), 'sheet row ' + i).toContainText('άγνωστο');
  await expect(page.getByTestId('sheet-loads').getByTestId('loads-nocut')).toBeVisible();
});
