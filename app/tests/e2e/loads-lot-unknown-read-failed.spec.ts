import { expect, test, type Page } from '@playwright/test';
import { athensDateTime, DAY_MS, TEST_NOW } from '../helpers/clock';
import { fixClock } from './helpers/clock';
import { iphone } from './helpers/iphone';
import { setup, fillStart, pickLot } from './helpers/farm';
import { goTab, openOrders, openSettings, showOrdersSection } from './helpers/tabs';
import { loadDemoAndSettle } from './helpers/demo';

// hata-137 (safety rule 1, constitution 2), the leftovers of hata-134: (1) the loads board drew NOTHING when job_harvest could not be read (no false claim, but it vanished without a word) → the existing error band;
// (2) a spray written while stock_lots could not be read had no mark that the lot is unknown (only the form said «άγνωστο») → a data marker `[lot_unknown]` in the note, no flag, no claim about stock;
// (3) the hata-134 stock_lots test never saved: here the record is really written and the stock movements are read back.
// Like hata-128..134 the browser refuses every read of ONE table from the test side only (the app has no hook for it).
test.describe.configure({ retries: 0 });   // a safety test is never retried
test.use({ viewport: { width: 375, height: 812 }, serviceWorkers: 'block' });

const BREAK = (table: string) => `(() => {
  const bad = (self) => { const n = (self.objectStore ? self.objectStore.name : self.name); if ((window.__breakRead || sessionStorage.getItem('__breakRead') === '1') && n === ${JSON.stringify(table)}) throw new DOMException('read refused by the test', 'UnknownError'); };
  for (const [proto, names] of [[IDBIndex.prototype, ['getAll', 'openCursor', 'openKeyCursor', 'get', 'count']], [IDBObjectStore.prototype, ['getAll', 'openCursor', 'get', 'count']]]) {
    for (const m of names) { const orig = proto[m]; proto[m] = function (...a) { bad(this); return orig.apply(this, a); }; }
  }
})();`;
const brk = (page: Page): Promise<void> => page.evaluate(() => { (window as unknown as { __breakRead: boolean }).__breakRead = true; sessionStorage.setItem('__breakRead', '1'); });
/** Every row of one table of the phone's database (the table the test refuses is never asked for here). */
const rowsOf = (page: Page, table: string): Promise<Array<Record<string, unknown>>> => page.evaluate((t) => new Promise((done, fail) => {
  const r = indexedDB.open('aloni');
  r.onerror = () => fail(r.error);
  r.onsuccess = () => { const q = r.result.transaction(t, 'readonly').objectStore(t).getAll(); q.onsuccess = () => done(q.result as Array<Record<string, unknown>>); q.onerror = () => fail(q.error); };
}), table);

const tomorrow = athensDateTime(Date.parse(TEST_NOW) + DAY_MS).slice(0, 10);
const data = { 'klv.db.cfg': { products: [{ id: 'sp', name: 'Σπανάκι' }], clients: [{ id: 'c1', name: 'Λαϊκή Νίκαιας' }] }, [`klv.db.day.${tomorrow}`]: { orders: { c1: { sp: 6 } } } };
const FILE = { name: 'k.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify({ app: 'klouves', at: TEST_NOW, data })) };

async function ordersWithImport(page: Page): Promise<void> {
  await page.addInitScript(BREAK('job_harvest'));
  await fixClock(page); await iphone(page); await openSettings(page);
  await loadDemoAndSettle(page, 'demo-season-load');
  await openOrders(page, 'klouves');
  await page.getByTestId('orders-file').setInputFiles(FILE);
  await showOrdersSection(page, 'loads');
  await expect(page.getByTestId('tomorrow-row').first()).toBeVisible();
}

test('Παραγγελίες: job_harvest unreadable → the loads board shows the error band, never a board of «0 cut» and never nothing', async ({ page }) => {
  await ordersWithImport(page);
  await expect(page.getByTestId('loads-panel').getByTestId('error-state')).toHaveCount(0);   // control: a readable table has no error band and draws the board
  await brk(page);
  await goTab(page, 'today'); await openOrders(page);
  await expect(page.getByTestId('loads-panel').getByTestId('error-state')).toBeVisible();
  await expect(page.getByTestId('loads-panel').getByTestId('tomorrow-row'), 'no card with numbers made of rows that did not read').toHaveCount(0);
});

test('Σήμερα: the loads line opens a sheet with the error band when job_harvest is unreadable', async ({ page }) => {
  await ordersWithImport(page);
  await goTab(page, 'today');
  await page.getByTestId('loads-line').click();
  await expect(page.getByTestId('sheet-loads').getByTestId('tomorrow-row').first()).toBeVisible();   // control
  await expect(page.getByTestId('sheet-loads').getByTestId('error-state')).toHaveCount(0);
  await page.getByTestId('sheet-close').first().click();
  await brk(page);
  await goTab(page, 'more'); await goTab(page, 'today');
  await page.getByTestId('loads-line').click();
  await expect(page.getByTestId('sheet-loads').getByTestId('error-state')).toBeVisible();
  await expect(page.getByTestId('sheet-loads').getByTestId('tomorrow-row')).toHaveCount(0);
});

/** Opens the spray form of the real farm, chooses the planting, the product and the worker, types the dose and the unit (the lot part is whatever the form offers). */
async function fillSpray(page: Page): Promise<void> {
  await page.getByTestId('spray-open').click();
  await page.getByRole('button', { name: 'Σπανάκι · Κάτω Κάμπος' }).click();
  await page.getByRole('button', { name: 'Kocide 2000' }).click();
  await page.getByRole('button', { name: 'Γιώργος' }).click();
  await fillStart(page);
  await page.getByTestId('spray-dose').fill('0,025');
  await page.getByTestId('spray-units').getByRole('button', { name: 'ml/στρ.', exact: true }).click();
}

test('Ψεκασμός (real farm): a spray saved while stock_lots is unreadable carries [lot_unknown], no lot, no flag and no stock movement', async ({ page }) => {
  await page.addInitScript(BREAK('stock_lots'));
  await fixClock(page); await iphone(page);
  await setup(page, false);
  // control: with a readable table the lot is offered, chosen, and the spray carries no marker
  await fillSpray(page);
  await expect(page.getByTestId('spray-lot-unknown')).toHaveCount(0);
  await pickLot(page);
  await page.getByTestId('spray-qty').fill('0,25');
  await page.getByTestId('spray-save').click();
  await expect(page.getByTestId('spray-saved')).toBeVisible();
  const before = await rowsOf(page, 'job_spray');
  expect(before).toHaveLength(1);
  expect(before[0]!.lot_key, 'control: the readable lot is recorded').toBeTruthy();
  expect(String(before[0]!.note ?? '')).not.toContain('lot_unknown');
  const movesBefore = (await rowsOf(page, 'stock_movements')).length;
  await brk(page);
  await goTab(page, 'more'); await goTab(page, 'today');
  await fillSpray(page);
  await expect(page.getByTestId('spray-lot-unknown')).toContainText('άγνωστο');
  await expect(page.getByTestId('spray-save')).toBeEnabled();
  await page.getByTestId('spray-save').click();
  await expect(page.getByTestId('spray-saved')).toBeVisible();
  const sprays = await rowsOf(page, 'job_spray');
  expect(sprays).toHaveLength(2);
  const mine = sprays.find((s) => s.id !== before[0]!.id)!;
  expect(mine.note, 'the unreadable lot is marked as DATA in the note').toBe('[lot_unknown]');
  expect(mine.lot_key, 'no lot is invented').toBeUndefined();
  expect(mine.qty_str).toBeUndefined();
  expect(Array.isArray(mine.flags) ? mine.flags : [], 'no flag: flags reach the audit output with a Greek label').not.toContain('lot_unknown');
  expect(mine.flags).not.toContain('stock_negative');
  const moves = await rowsOf(page, 'stock_movements');
  expect(moves.filter((m) => m.job_id === mine.job_id), 'no stock_movements row for the spray written without a lot').toHaveLength(0);
  expect(moves, 'nothing else was written to the stock either').toHaveLength(movesBefore);
});
