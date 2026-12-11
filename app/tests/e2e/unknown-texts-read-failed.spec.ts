import { expect, test, type Page } from '@playwright/test';
import { athensDateTime, DAY_MS, TEST_NOW } from '../helpers/clock';
import { fixClock } from './helpers/clock';
import { iphone } from './helpers/iphone';
import { setup } from './helpers/farm';
import { goTab, openOrders, openSettings } from './helpers/tabs';
import { loadDemoAndSettle } from './helpers/demo';

// hata-134 (safety rule 1, constitution 2): screens that said «no spray yet», «0 to cut», «no planting» or «0 crates cut» from `rows ?? []` when the phone could not READ the table.
// Like hata-128..132 the browser refuses every read of ONE table from the test side only (the app has no hook); the screens must say «άγνωστο» (the existing wording). Every test first checks that a SUCCESSFUL read says no «άγνωστο».
test.describe.configure({ retries: 0 });   // a safety test is never retried
test.use({ viewport: { width: 375, height: 812 }, serviceWorkers: 'block' });

const BREAK = (table: string) => `(() => {
  const bad = (self) => { const n = (self.objectStore ? self.objectStore.name : self.name); if ((window.__breakRead || sessionStorage.getItem('__breakRead') === '1') && n === ${JSON.stringify(table)}) throw new DOMException('read refused by the test', 'UnknownError'); };
  for (const [proto, names] of [[IDBIndex.prototype, ['getAll', 'openCursor', 'openKeyCursor', 'get', 'count']], [IDBObjectStore.prototype, ['getAll', 'openCursor', 'get', 'count']]]) {
    for (const m of names) { const orig = proto[m]; proto[m] = function (...a) { bad(this); return orig.apply(this, a); }; }
  }
})();`;
const brk = (page: Page): Promise<void> => page.evaluate(() => { (window as unknown as { __breakRead: boolean }).__breakRead = true; sessionStorage.setItem('__breakRead', '1'); });

async function seasonDemo(page: Page, table: string): Promise<void> {
  await page.addInitScript(BREAK(table));
  await fixClock(page); await iphone(page); await openSettings(page);
  await loadDemoAndSettle(page, 'demo-season-load');
}
async function realFarm(page: Page, table: string): Promise<void> {
  await page.addInitScript(BREAK(table));
  await fixClock(page); await iphone(page);
  await setup(page, false);   // a real farm: one field, one planting (Σπανάκι), Kocide 2000 with a lot of 4,5 kg, one worker
}

// 1 + 2: the crop page
for (const table of ['job_spray', 'job_plantings']) {
  test(`Φυτά → crop page: an unreadable ${table} table is «άγνωστο», never «no sprays yet» or «0 to cut»`, async ({ page }) => {
    await seasonDemo(page, table);
    await goTab(page, 'crops');
    await expect(page.getByTestId('crop-open').first()).toBeVisible();
    await page.getByTestId('crop-open').filter({ hasText: 'Χωρίς αναμονή' }).first().click();
    await expect(page.getByTestId('crop-status')).toContainText('Για κοπή:');   // control: readable tables count the free plantings
    await expect(page.getByTestId('crop-status')).not.toContainText('άγνωστο');
    await expect(page.getByTestId('detail-spray-unknown')).toHaveCount(0);
    await page.getByTestId('detail-back').click();
    await brk(page);
    await goTab(page, 'more'); await goTab(page, 'crops');
    await expect(page.getByTestId('crop-open').first()).toBeVisible();
    await page.getByTestId('crop-open').filter({ hasText: 'Άγνωστη αναμονή' }).first().click();
    await expect(page.getByTestId('detail-spray-unknown')).toContainText('άγνωστο');
    await expect(page.getByTestId('detail-nospray'), 'no «there are no sprays» claim from rows that did not read').toHaveCount(0);
    await expect(page.getByTestId('detail-lastspray')).toHaveCount(0);
    await expect(page.getByTestId('crop-status')).toContainText('Για κοπή: — άγνωστο από');
    await expect(page.getByTestId('crop-status')).not.toContainText('Για κοπή: 0');
  });
}

test('Φυτά → crop page: with plantings unreadable the page does not say «no sprays yet» either', async ({ page }) => {
  await seasonDemo(page, 'plantings');
  await goTab(page, 'crops');
  await expect(page.getByTestId('crop-open').first()).toBeVisible();
  await brk(page);
  await goTab(page, 'more'); await goTab(page, 'crops');
  await expect(page.getByTestId('error-state')).toBeVisible();
  await page.getByTestId('crop-open').first().click();
  await expect(page.getByTestId('detail-spray-unknown')).toContainText('άγνωστο');
  await expect(page.getByTestId('detail-nospray')).toHaveCount(0);
});

// 3 + 5: the crops list
test('Φυτά: plantings unreadable → every crop chip says «άγνωστο», never «Χωρίς φύτευση» (Demo)', async ({ page }) => {
  await seasonDemo(page, 'plantings');
  await goTab(page, 'crops');
  const chips = page.getByTestId('crop-open').locator('.ds-chip');
  await expect(chips.first()).toBeVisible();
  await expect(page.getByTestId('error-state')).toHaveCount(0);   // control: a readable table has no error band
  await brk(page);
  await goTab(page, 'more'); await goTab(page, 'crops');
  await expect(page.getByTestId('error-state')).toBeVisible();
  await expect(chips.first()).toBeVisible();
  const n = await chips.count();
  for (let i = 0; i < n; i += 1) await expect(chips.nth(i), 'chip ' + i).toHaveText('Άγνωστη αναμονή');
});

test('Φυτά (real farm): plantings unreadable → the error band, and no «no data» claim for the crops list', async ({ page }) => {
  await realFarm(page, 'plantings');
  await goTab(page, 'crops');
  await expect(page.getByTestId('crop-open').first()).toBeVisible();   // control: the readable farm lists its crop
  await expect(page.getByTestId('error-state')).toHaveCount(0);
  await brk(page);
  await goTab(page, 'more'); await goTab(page, 'crops');
  await expect(page.getByTestId('error-state')).toBeVisible();
  await expect(page.getByTestId('empty-state'), 'a crops list that could not be read is not an empty one').toHaveCount(0);
});

test('Χωράφια (real farm): parcels unreadable → only the error band; the empty list does not read as «no fields»', async ({ page }) => {
  await realFarm(page, 'parcels');
  await goTab(page, 'parcels');
  await expect(page.getByTestId('parcel-open').first()).toBeVisible();   // control
  await expect(page.getByTestId('error-state')).toHaveCount(0);
  await brk(page);
  await goTab(page, 'more'); await goTab(page, 'parcels');
  await expect(page.getByTestId('error-state')).toBeVisible();
  await expect(page.getByTestId('empty-state')).toHaveCount(0);
  await expect(page.getByTestId('parcel-open')).toHaveCount(0);
  await expect(page.getByTestId('parcels-free')).toHaveCount(0);
});

// 4: the crates cut in 7 days (Παραγγελίες)
test('Παραγγελίες: job_harvest unreadable → «κόπηκαν σε 7 ημέρες» says «άγνωστο», never 0 crates', async ({ page }) => {
  const tomorrow = athensDateTime(Date.parse(TEST_NOW) + DAY_MS).slice(0, 10);
  const data = { 'klv.db.cfg': { products: [{ id: 'sp', name: 'Σπανάκι' }], clients: [{ id: 'c1', name: 'Λαϊκή Νίκαιας' }] }, [`klv.db.day.${tomorrow}`]: { orders: { c1: { sp: 6 } } } };
  await seasonDemo(page, 'job_harvest');
  await openOrders(page, 'klouves');
  await page.getByTestId('orders-file').setInputFiles({ name: 'k.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify({ app: 'klouves', at: TEST_NOW, data })) });
  await expect(page.getByTestId('orders-spinach-free')).toBeVisible();
  await expect(page.getByTestId('orders-spinach-free')).not.toContainText('άγνωστο');   // control
  await brk(page);
  await goTab(page, 'today'); await openOrders(page, 'klouves');
  await expect(page.getByTestId('orders-spinach-free')).toBeVisible();
  await expect(page.getByTestId('orders-spinach-free')).toContainText(/κόπηκαν σε 7 ημέρες: — άγνωστο/);
});

// 6: the spray form
test('Ψεκασμός: crops unreadable → the planting buttons name the crop «άγνωστο», not a bare «· field»', async ({ page }) => {
  await seasonDemo(page, 'crops');
  await goTab(page, 'more'); await goTab(page, 'today');
  await page.getByTestId('spray-open').click();
  const buttons = page.locator('.spray-v2 .spray-choices').nth(0).locator('button');
  // dv-31: the tiles are grouped under their field heading, so a tile's visible text is the crop and its accessible name («crop · field») is what the old check read from innerText: both are asserted
  const names = () => buttons.evaluateAll((els) => els.map((e) => e.getAttribute('aria-label') ?? ''));
  await expect(buttons.first()).toBeVisible();
  const texts = await names();
  expect(texts.length).toBeGreaterThan(0);
  for (const x of texts) expect(x, 'control: a readable crops table names every crop').not.toMatch(/^\s*·|άγνωστο/);
  for (const x of await buttons.allInnerTexts()) expect(x, 'control: the visible tile text names the crop too').not.toMatch(/^\s*·|άγνωστο/);
  await page.getByTestId('spray-back').click();
  await brk(page);
  await goTab(page, 'more'); await goTab(page, 'today');
  await page.getByTestId('spray-open').click();
  await expect(buttons.first()).toBeVisible();
  const broken = await names();
  expect(broken.length).toBe(texts.length);
  for (const x of broken) expect(x).toMatch(/^— άγνωστο · \S/);   // the same string as before, now the tile's accessible name
  for (const x of await buttons.allInnerTexts()) expect(x, 'the visible tile text says «άγνωστο» for the crop').toMatch(/^— άγνωστο/);
});

test('Ψεκασμός (real farm): stock_lots unreadable → the lot part says «άγνωστο», the record can still be written', async ({ page }) => {
  await realFarm(page, 'stock_lots');
  await page.getByTestId('spray-open').click();
  await page.getByRole('button', { name: 'Kocide 2000' }).click();
  await expect(page.getByRole('heading', { name: 'Παρτίδα (προαιρετικό)' })).toBeVisible();   // control: the readable table offers the lot
  await expect(page.getByTestId('spray-lot-unknown')).toHaveCount(0);
  await page.getByTestId('spray-back').click();
  await brk(page);
  await goTab(page, 'more'); await goTab(page, 'today');
  await page.getByTestId('spray-open').click();
  await page.getByRole('button', { name: 'Kocide 2000' }).click();
  await expect(page.getByTestId('spray-lot-unknown')).toContainText('άγνωστο');
  await expect(page.getByTestId('spray-save')).toBeEnabled();   // nothing is blocked: the dose and the label do not come from this table
});
