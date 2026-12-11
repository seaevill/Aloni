import { expect, test, type Page } from '@playwright/test';
import { athensDateTime, DAY_MS, TEST_NOW } from '../helpers/clock';
import { fixClock } from './helpers/clock';
import { iphone } from './helpers/iphone';
import { openOrders, openSettings, openWorkerView, showOrdersSection } from './helpers/tabs';
import { loadDemoAndSettle } from './helpers/demo';

// dv-11 (design v2): Παραγγελίες is the fifth owner tab (loads board, dispatch, store, 7-day crates, customers); Άλλα loses two rows; workers never get the tab, nor customer names or prices.
test.use({ serviceWorkers: 'block' });      // no service worker: a reload cannot be cut short by it
const tomorrow = athensDateTime(Date.parse(TEST_NOW) + DAY_MS).slice(0, 10);
const data = { 'klv.db.cfg': { products: [{ id: 'sp', name: 'Σπανάκι' }, { id: 'ro', name: 'Ρόκα' }], clients: [{ id: 'c1', name: 'Λαϊκή Νίκαιας' }, { id: 'c2', name: 'Μανάβικο Νίκος' }] },
  [`klv.db.day.${tomorrow}`]: { orders: { c1: { sp: 6, ro: 4.5 }, c2: { sp: 3 } } } };
const FILE = { name: 'k.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify({ app: 'klouves', at: TEST_NOW, data })) };

async function seasonDemo(page: Page): Promise<void> {
  await page.setViewportSize({ width: 375, height: 812 }); await fixClock(page); await iphone(page); await openSettings(page);
  await loadDemoAndSettle(page, 'demo-season-load'); await expect(page.getByTestId('demo-banner')).toBeVisible();
}

test('five tabs; Παραγγελίες opens the day in one tap: board, dispatch, store, crates, customers, in that order', async ({ page }) => {
  await seasonDemo(page);
  expect(await page.locator('nav.tabs button').evaluateAll((els) => els.map((e) => (e as HTMLElement).dataset.tab))).toEqual(['today', 'crops', 'parcels', 'orders', 'more']);
  await expect(page.locator('nav.tabs [data-tab="orders"] .lbl')).toHaveText('Παραγγελίες');
  await openOrders(page); await expect(page.locator('nav.tabs [data-tab="orders"]')).toHaveAttribute('aria-current', 'page'); await expect(page).toHaveURL(/#\/demo\/orders/);
  await expect(page.getByTestId('orders-nav').locator('button')).toHaveCount(4);          // op-4b: the tab is four blocks, one at a time, opened in this order by the chip row
  expect(await page.getByTestId('orders-nav').locator('button').evaluateAll((els) => els.map((e) => (e as HTMLElement).dataset.testid))).toEqual(['orders-nav-loads', 'orders-nav-dispatch', 'orders-nav-store', 'orders-nav-klouves']);
  await showOrdersSection(page, 'klouves');
  await page.getByTestId('orders-file').setInputFiles(FILE);
  await showOrdersSection(page, 'loads');
  await expect(page.getByTestId('tomorrow-row').first()).toBeVisible();           // the board is on the tab itself: no second tap beyond the tab
  await showOrdersSection(page, 'dispatch');
  await page.getByTestId('dispatch-tomorrow').click();
  for (const name of ['Λαϊκή Νίκαιας', 'Μανάβικο Νίκος']) await expect(page.getByTestId('dispatch-client').filter({ hasText: name })).toHaveCount(1);      // hata-80: the import adds its two clients; the Demo's own typed orders stay (before, the import replaced them)
  const shown = await page.getByTestId('dispatch-client').locator('strong').allTextContents();      // the EXACT set: the file's two clients plus the six typed clients of the season Demo, nothing else (no duplicate under another name)
  expect([...shown].sort()).toEqual(['Λαϊκή Νίκαιας', 'Μανάβικο Νίκος', ...['Α', 'Β', 'Γ', 'Δ', 'Ε', 'ΣΤ'].map((c) => `Πελάτης ${c}`)].sort());
  const topsOf = (ids: string[]) => page.evaluate((list) => list.map((id) => { const r = document.querySelector(`[data-testid="${id}"]`)?.getBoundingClientRect(); return r ? r.top + window.scrollY : -1; }), ids);
  const inOrder = (ids: string[], tops: number[]) => expect(tops.every((x) => x >= 0) && [...tops].sort((a, b) => a - b).join() === tops.join(), `${ids.join(' < ')}: ${tops.join(', ')}`).toBe(true);
  // the old single-page order (loads < dispatch < store-stock < today-numbers < open-customers) is now the order of the chips; inside a block it is kept: the customers row comes before the dispatch, the 7-day tile before the store rows
  const dispatchIds = ['open-customers', 'dispatch']; inOrder(dispatchIds, await topsOf(dispatchIds));
  await showOrdersSection(page, 'store');
  const storeIds = ['today-numbers', 'store-stock']; inOrder(storeIds, await topsOf(storeIds));
  await showOrdersSection(page, 'dispatch');
  await page.getByTestId('open-customers').click(); await page.getByTestId('customers-back').click();      // Πελάτες › opens and comes back to the tab
  await showOrdersSection(page, 'store');
  await page.getByTestId('today-cut7-big').click(); await page.getByTestId('crates-28-open').click();      // the 7-day number opens the sheet, the 28-day one opens from it
  await expect(page.getByTestId('sheet-crates')).toBeVisible();
});

test('Σήμερα keeps one loads line (it opens the board as a sheet) and no 7-day number; Αποθήκη has no store block; Άλλα has no Παραγγελίες and Πελάτες rows', async ({ page }) => {
  await seasonDemo(page);
  await page.locator('nav.tabs [data-tab="today"]').click(); await expect(page.getByTestId('cut-today')).toBeVisible();
  await expect(page.getByTestId('today-numbers')).toHaveCount(0);
  await page.getByTestId('loads-line').click(); await expect(page.getByTestId('sheet-loads')).toBeVisible(); await page.getByTestId('sheet-close').first().click();
  await page.locator('nav.tabs [data-tab="more"]').click(); await expect(page.getByTestId('more-menu')).toBeVisible();
  for (const gone of ['open-orders', 'open-customers']) await expect(page.getByTestId(gone), gone).toHaveCount(0);
  await page.getByTestId('open-stock').click(); await expect(page.getByTestId('store-stock')).toHaveCount(0);
  await openOrders(page, 'store'); await page.getByTestId('store-row').first().click();                             // moved, not dropped: the same rows open the same sheet
  await expect(page.getByTestId('store-sheet')).toBeVisible();
});

test('old and new addresses: #/own/more, #/own/stock and #/own/orders open their screens; a reload comes back to the tab', async ({ page }) => {
  await iphone(page);
  await page.goto('about:blank'); await page.goto('/#/own/more'); await expect(page.getByTestId('more-menu')).toBeVisible();
  await page.goto('about:blank'); await page.goto('/#/own/stock'); await expect(page.locator('h1')).toContainText('Αποθήκη');
  await page.goto('about:blank'); await page.goto('/#/own/orders'); await expect(page.getByTestId('orders-tab')).toBeVisible();
  await expect(page.locator('nav.tabs [data-tab="orders"]')).toHaveAttribute('aria-current', 'page');
});

test('a worker never sees the owner bar, the Παραγγελίες tab or a customer name (escape attempt: the owner address in the worker view)', async ({ page }) => {
  await seasonDemo(page);
  await openOrders(page, 'klouves');
  await page.getByTestId('orders-file').setInputFiles(FILE);
  await showOrdersSection(page, 'dispatch');
  await expect(page.getByTestId('dispatch')).toBeVisible();
  await page.locator('nav.tabs [data-tab="more"]').click();
  await openWorkerView(page); await page.getByRole('button', { name: 'Νίκος' }).click();
  await expect(page.getByTestId('worker-app')).toBeVisible();
  await page.evaluate(() => { location.hash = '#/demo/orders'; });                 // typing the owner's address does not open the owner's screens
  await page.waitForTimeout(300); await expect(page.getByTestId('worker-app')).toBeVisible();
  for (const owner of ['nav.tabs', '[data-tab="orders"]', '[data-testid="orders-tab"]']) await expect(page.locator(owner), owner).toHaveCount(0);
  const body = await page.locator('body').innerText();
  for (const secret of ['Λαϊκή Νίκαιας', 'Μανάβικο', '€']) expect(body, `the worker screen must not show «${secret}»`).not.toContain(secret);
});

for (const width of [320, 375]) {
  test(`the dispatch day picker is one row at ${width} px: four controls on the same top, none overflows, arrows are at least 44 px`, async ({ page }) => {
    await seasonDemo(page);
    await page.setViewportSize({ width, height: 812 });
    await openOrders(page, 'klouves');
    await page.getByTestId('orders-file').setInputFiles(FILE);
    await showOrdersSection(page, 'dispatch');
    await expect(page.getByTestId('dispatch-days')).toBeVisible();      // hata-80: the import now reads the stored file first, so the picker is there a moment later
    const boxes = await page.getByTestId('dispatch-days').locator('button').evaluateAll((els) => els.map((e) => { const r = e.getBoundingClientRect(); return { top: r.top, left: r.left, right: r.right, w: r.width, h: r.height }; }));
    expect(boxes).toHaveLength(4);
    expect(Math.max(...boxes.map((b) => b.top)) - Math.min(...boxes.map((b) => b.top)), 'all four on one row').toBeLessThanOrEqual(2);
    for (const b of boxes) { expect(b.left).toBeGreaterThanOrEqual(0); expect(b.right).toBeLessThanOrEqual(width); expect(Math.min(b.w, b.h)).toBeGreaterThanOrEqual(44); }
  });
}
