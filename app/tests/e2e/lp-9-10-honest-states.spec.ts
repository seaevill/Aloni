import { expect, test, type Page } from '@playwright/test';
import { fixClock } from './helpers/clock';
import { iphone } from './helpers/iphone';
import { goTab, openOrders, openSettings } from './helpers/tabs';
import { loadDemoAndSettle } from './helpers/demo';

// lp-9 / lp-10 (safety display, «unknown is never empty»): (9) a sheet drew «no plantings to cut» / «no fields» while its rows were still on their way (`rows ?? []`, 80-200 ms on a real phone);
// (10) when the planting table could not be READ, Σήμερα said only «something went wrong» and the conditions card with the re-entry line vanished. Both are the same rule: a list nobody has read yet,
// or could not read, is not an empty list. A safety test is never retried.
test.describe.configure({ retries: 0 });
test.use({ viewport: { width: 375, height: 812 }, serviceWorkers: 'block' });

// a slow phone without CDP (WebKit has none): once `__slow` is set, every IndexedDB read answers after a fixed delay (the same pattern as dl-1-what-happened-load); a refused read is the hata-130 pattern (the app has no hook)
const INIT = `(() => {
  const SLOW_MS = 900;
  const own = Object.getOwnPropertyDescriptor(IDBRequest.prototype, 'onsuccess');
  Object.defineProperty(IDBRequest.prototype, 'onsuccess', { configurable: true, get() { return own.get.call(this); }, set(h) {
    own.set.call(this, typeof h === 'function' && window.__slow ? function (ev) { setTimeout(() => h.call(this, ev), SLOW_MS); } : h);
  } });
  const bad = (self) => { const n = (self.objectStore ? self.objectStore.name : self.name); if ((window.__breakRead || sessionStorage.getItem('__breakRead') === '1') && n === (window.__breakTable || sessionStorage.getItem('__breakTable') || 'plantings')) throw new DOMException('read refused by the test', 'UnknownError'); };
  for (const [proto, names] of [[IDBIndex.prototype, ['getAll', 'openCursor', 'openKeyCursor', 'get', 'count']], [IDBObjectStore.prototype, ['getAll', 'openCursor', 'get', 'count']]]) {
    for (const m of names) { const orig = proto[m]; proto[m] = function (...a) { bad(this); return orig.apply(this, a); }; }
  }
})();`;
const flag = (page: Page, name: '__slow' | '__breakRead'): Promise<void> => page.evaluate((n) => { (window as unknown as Record<string, boolean>)[n] = true; }, name);
const breakTable = (page: Page, table: string): Promise<void> => page.evaluate((tb) => { const w = window as unknown as { __breakTable: string; __breakRead: boolean }; w.__breakTable = tb; w.__breakRead = true; sessionStorage.setItem('__breakTable', tb); sessionStorage.setItem('__breakRead', '1'); }, table);   // the session flags survive a reload: a sheet address comes back with the read refused from its first read

async function seasonDemo(page: Page): Promise<void> {
  await page.addInitScript(INIT);
  await fixClock(page);
  await iphone(page);
  await openSettings(page);
  await loadDemoAndSettle(page, 'demo-season-load');
}
/** records every frame in which the sheet says «nothing here» (the why-line) while it is open */
const watchEmptyClaim = (page: Page, sheet: string): Promise<void> => page.evaluate((s) => {
  const w = window as unknown as { __claims: string[] }; w.__claims = [];
  new MutationObserver(() => { const el = document.querySelector(`[data-testid="${s}"] [data-testid="sheet-why"]`); if (el) w.__claims.push(el.textContent ?? ''); }).observe(document.body, { childList: true, subtree: true, characterData: true });
}, sheet);
const claims = (page: Page): Promise<string[]> => page.evaluate(() => (window as unknown as { __claims: string[] }).__claims);

test('lp-9: «Για κοπή σήμερα» says «loading» while its rows are on the way, never «no plantings to cut»', async ({ page }) => {
  await seasonDemo(page);
  await expect(page.getByTestId('num-cut').locator('strong')).not.toContainText('άγνωστο');   // control: the readable Demo has plantings to cut
  await flag(page, '__slow'); await watchEmptyClaim(page, 'sheet-cut');
  await page.getByTestId('num-cut').click();
  await expect(page.getByTestId('sheet-cut')).toBeVisible();
  await expect(page.getByTestId('sheet-cut').getByTestId('sheet-loading')).toHaveText('Φόρτωση…');
  await expect(page.getByTestId('sheet-cut').getByTestId('sheet-why')).toHaveCount(0);
  await expect(page.getByTestId('sheet-cut').getByTestId('sheet-group').first(), 'the groups come with the data').toBeVisible({ timeout: 15_000 });
  await expect(page.getByTestId('sheet-cut').getByTestId('sheet-loading')).toHaveCount(0);
  expect(await claims(page), 'never a frame that said «nothing here»').toEqual([]);
});

test('lp-9: the field list and the crop list say «loading» while their rows are on the way', async ({ page }) => {
  await seasonDemo(page);
  await page.locator('nav.tabs [data-tab="parcels"]').click();
  await flag(page, '__slow'); await watchEmptyClaim(page, 'sheet-parcels');
  await page.getByTestId('kpi-parcels').click();
  await expect(page.getByTestId('sheet-parcels').getByTestId('sheet-loading')).toBeVisible();
  await expect(page.getByTestId('sheet-parcels').locator('.ds-row').first()).toBeVisible({ timeout: 15_000 });
  expect(await claims(page)).toEqual([]);
  await page.getByTestId('sheet-close').click();
  await page.locator('nav.tabs [data-tab="crops"]').click();
  await watchEmptyClaim(page, 'sheet-crops');
  await page.getByTestId('kpi-crops').click();
  await expect(page.getByTestId('sheet-crops').getByTestId('sheet-loading')).toBeVisible();
  await expect(page.getByTestId('sheet-crops').locator('.ds-row').first()).toBeVisible({ timeout: 15_000 });
  expect(await claims(page)).toEqual([]);
});

test('lp-10: an unreadable planting table keeps the conditions card and a re-entry line «άγνωστο» for every field (and the error band says why)', async ({ page }) => {
  await seasonDemo(page);
  await expect(page.getByTestId('rei-line').first()).toBeVisible();   // control: readable, the Demo has a re-entry line, and it is not «unknown»
  await expect(page.getByTestId('rei-line').first()).not.toContainText('άγνωστο');
  await flag(page, '__breakRead');
  await goTab(page, 'more'); await goTab(page, 'today');
  await expect(page.getByTestId('error-state')).toBeVisible();
  await expect(page.getByTestId('conditions'), 'the card is not swallowed by the error band').toBeVisible();
  const rei = page.getByTestId('rei-line');
  await expect(rei.first()).toBeVisible();
  for (let i = 0; i < await rei.count(); i += 1) { await expect(rei.nth(i), 'rei line ' + i).toContainText('Επανείσοδος: άγνωστο'); await expect(rei.nth(i)).toHaveAttribute('data-state', 'unknown'); }
  await expect(page.getByTestId('cut-line').filter({ hasText: 'ελεύθερη' })).toHaveCount(0);   // escape: no planting is drawn free from a table nobody read
  await expect(page.getByTestId('num-cut'), 'nor counted as free on the card (rk-1 4c-2)').toHaveCount(0);
});

// the failure path of lp-9: a table that could not be READ is not «nothing here». The sheet says so with the existing error band and never draws its «none» line (a refused read, same injection as lp-10).
const noNone = async (page: Page, sheet: string): Promise<void> => {
  await expect(page.getByTestId(sheet).getByTestId('sheet-unreadable-read').getByTestId('error-state')).toBeVisible();
  await expect(page.getByTestId(sheet).getByTestId('sheet-why')).toHaveCount(0);
  await expect(page.getByTestId(sheet).getByTestId('sheet-loading')).toHaveCount(0);
  // round 2 (Codex P2): the fact lines count too. A value drawn from a table nobody could read says «άγνωστο», never «no cut was written» / «no harvest recorded» / «nothing was cut»
  const facts = await page.getByTestId(sheet).locator('.ds-fact-value').allInnerTexts();
  for (const f of facts) expect(f, 'fact value').not.toMatch(/δεν έχει γραφτεί|δεν έχει καταγραφεί|καμία κοπή|δεν γράφτηκε/);
  await expect(page.getByTestId(sheet)).not.toContainText(/Δεν είναι μηδέν|δεν έχει γραφτεί κοπή|δεν έχει καταγραφεί συγκομιδή/);
};
for (const table of ['plantings', 'parcels']) {
  test(`lp-9 failure path: «Για κοπή σήμερα» with ${table} unreadable shows the error band, never «no plantings to cut»`, async ({ page }) => {
    await seasonDemo(page);
    await page.getByTestId('num-cut').click();
    await expect(page.getByTestId('sheet-cut').getByTestId('sheet-group').first()).toBeVisible();   // control: readable, the Demo has groups
    await breakTable(page, table);
    await page.reload();   // the sheet address comes back, the read refused from its first read
    await expect(page.getByTestId('sheet-cut')).toBeVisible();
    await noNone(page, 'sheet-cut');
  });
}
test('lp-9 failure path: the field list with parcels unreadable shows the error band, never «no fields»', async ({ page }) => {
  await seasonDemo(page);
  await page.locator('nav.tabs [data-tab="parcels"]').click();
  await page.getByTestId('kpi-parcels').click();
  await expect(page.getByTestId('sheet-parcels').locator('.ds-row').first()).toBeVisible();
  await breakTable(page, 'parcels'); await page.reload();
  await expect(page.getByTestId('sheet-parcels')).toBeVisible();
  await noNone(page, 'sheet-parcels');
});
test('lp-9 failure path: the crop list with crops unreadable shows the error band, never «no crops»', async ({ page }) => {
  await seasonDemo(page);
  await page.locator('nav.tabs [data-tab="crops"]').click();
  await page.getByTestId('kpi-crops').click();
  await expect(page.getByTestId('sheet-crops').locator('.ds-row').first()).toBeVisible();
  await breakTable(page, 'crops'); await page.reload();
  await expect(page.getByTestId('sheet-crops')).toBeVisible();
  await noNone(page, 'sheet-crops');
});
test('lp-9 failure path: a crop sheet with plantings unreadable shows the error band, never «no plantings»', async ({ page }) => {
  await seasonDemo(page);
  await page.locator('nav.tabs [data-tab="crops"]').click();
  await page.getByTestId('kpi-crops').click();
  await page.getByTestId('sheet-crops').locator('button.ds-row').first().click();
  await expect(page.getByTestId('sheet-crop')).toBeVisible();
  await breakTable(page, 'plantings'); await page.reload();
  await expect(page.getByTestId('sheet-crop')).toBeVisible();
  await noNone(page, 'sheet-crop');
});

for (const table of ['job_harvest', 'plantings']) {
  test(`lp-9 failure path (round 2): a crop sheet with ${table} unreadable says «άγνωστο» in its fact lines, not «no cut written» / «no harvest recorded»`, async ({ page }) => {
    await seasonDemo(page);
    await page.locator('nav.tabs [data-tab="crops"]').click();
    await page.getByTestId('kpi-crops').click();
    await page.getByTestId('sheet-crops').locator('button.ds-row').first().click();
    await expect(page.getByTestId('sheet-crop').locator('.ds-fact-value').first()).toBeVisible();
    await breakTable(page, table); await page.reload();
    await expect(page.getByTestId('sheet-crop')).toBeVisible();
    await noNone(page, 'sheet-crop');
    await expect(page.getByTestId('sheet-crop').locator('.ds-fact-value').filter({ hasText: 'άγνωστο' }).first()).toBeVisible();
  });
}
test('lp-9 failure path (round 2): the crates sheet with job_harvest unreadable shows the error band, no total, never «nothing was cut»', async ({ page }) => {
  await seasonDemo(page);
  await openOrders(page, 'store');
  await page.getByTestId('today-cut7-big').click();
  await expect(page.getByTestId('sheet-crates').locator('.ds-bignum-value')).toHaveText(/\d/);   // control: readable, a number
  await breakTable(page, 'job_harvest'); await page.reload();
  await expect(page.getByTestId('sheet-crates')).toBeVisible();
  await noNone(page, 'sheet-crates');
  await expect(page.getByTestId('sheet-crates').locator('.ds-bignum-value')).not.toHaveText(/^\d+$/);
});
test('lp-9 failure path (round 2): Σήμερα with the jobs table unreadable says no «no jobs» line (error band instead)', async ({ page }) => {
  await seasonDemo(page);
  await breakTable(page, 'jobs');
  await goTab(page, 'more'); await goTab(page, 'today');
  await expect(page.getByTestId('error-state')).toBeVisible();
  await expect(page.getByTestId('jobs-none')).toHaveCount(0);
});
