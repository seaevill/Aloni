import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { goTab, openOrders, openWorkerView, showOrdersSection } from './helpers/tabs';
import { iphone } from './helpers/iphone';
import { loadDemoAndSettle } from './helpers/demo';
import { athensDateTime, DAY_MS, TEST_NOW } from '../helpers/clock';
import { workerView } from './helpers/worker-view';

// UX bar on the screens ux-bar.spec.ts never opens (ev-13): detail screens, sheets, forms and the worker tabs, with the full-season Demo.
// Same bar as ux-bar.spec.ts (targets >= 56 x 44, text >= 14 px, no serious axe issue, no sideways scroll); the worker app uses 72 px (kurallar 7).
// Anything still failing is listed in KNOWN with its ticket and goes away when that ticket lands; a listed entry that no longer fails fails the test.
// key = start of the failure text; browsers = where it is expected to fail (an entry is only active in those browsers); why = ticket and reason.
const KNOWN: Record<string, { browsers: string[]; why: string }> = {
};

const TARGETS = 'button, a, input, select, summary, [role=button], [role=tab], [role=switch]';

async function audit(page: Page, at: string): Promise<string[]> {
  await page.waitForTimeout(300);
  const found = await page.evaluate((targets) => {
    const out: string[] = [];
    const visible = (e: Element) => e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden';
    const label = (e: Element) => (e as HTMLElement).dataset.testid ?? `${e.tagName.toLowerCase()}:${(e.textContent ?? '').trim().slice(0, 16)}`;
    const worker = document.querySelector('[data-testid=worker-app]');
    if (document.documentElement.scrollWidth > 375) out.push(`scrollWidth ${document.documentElement.scrollWidth}`);
    for (const e of document.querySelectorAll(targets)) {
      if ((e as HTMLInputElement).type === 'hidden' || !visible(e)) continue;
      const r = e.getBoundingClientRect();
      const minH = worker?.contains(e) ? 72 : 56;
      if (r.height < minH - 0.5 || r.width < 44 - 0.5) out.push(`target ${label(e)} ${Math.round(r.width)}x${Math.round(r.height)} (min ${minH})`);
    }
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let n = walker.nextNode(); n; n = walker.nextNode()) {
      const el = n.parentElement;
      if (el && (n.textContent ?? '').trim() && visible(el) && parseFloat(getComputedStyle(el).fontSize) < 14) out.push(`font ${label(el)} ${getComputedStyle(el).fontSize}`);
    }
    return out;
  }, TARGETS);
  const axe = await new AxeBuilder({ page }).analyze();
  return [...found, ...axe.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical').map((v) => `axe ${v.id} (${v.impact})`)].map((f) => `${at}: ${f}`);
}

const leave = async (page: Page) => { await page.getByRole('button', { name: /Πίσω|Επιστροφή|Back|Geri/ }).first().click(); };
const closeSheet = async (page: Page) => { await page.getByTestId('sheet-close').first().click(); };

test('UX bar on detail screens, sheets, forms and worker tabs with the season Demo', async ({ page, browserName }) => {
  test.setTimeout(150_000);
  page.setDefaultTimeout(15_000);
  await page.clock.setFixedTime(new Date(TEST_NOW));   // dv-10: after 12:00 in Athens the loads line is about tomorrow, whatever hour the test runs at
  const errors = await iphone(page);
  const seen: string[] = [];
  const visited: string[] = [];
  const at = async (name: string) => { visited.push(name); seen.push(...(await audit(page, name))); };
  await goTab(page, 'more'); await page.getByTestId('open-settings').click(); await loadDemoAndSettle(page, 'demo-season-load');
  await expect(page.getByTestId('demo-banner')).toBeVisible();

  // tomorrow's orders (a Κλούβες file for the Demo farm's crops) so that «Αύριο φεύγουν» has rows to open
  const tomorrow = athensDateTime(Date.parse(TEST_NOW) + DAY_MS).slice(0, 10);
  const data = { 'klv.db.cfg': { products: [{ id: 'sp', name: 'Σπανάκι' }, { id: 'ro', name: 'Ρόκα' }], clients: [{ id: 'c1', name: 'Demo πελάτης' }] }, [`klv.db.day.${tomorrow}`]: { orders: { c1: { sp: 6, ro: 4 } } } };
  await openOrders(page, 'klouves');
  await page.getByTestId('orders-file').setInputFiles({ name: 'k.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify({ app: 'klouves', at: new Date().toISOString(), data })) });
  await at('orders-klouves');      // op-4b: the Παραγγελίες tab is four blocks, one shown at a time: the UX bar is read on every one of them (the import, the board, the dispatch, the store and the tile)
  await showOrdersSection(page, 'loads'); await expect(page.getByTestId('tomorrow-row').first()).toBeVisible(); await at('orders');
  await showOrdersSection(page, 'dispatch'); await expect(page.getByTestId('dispatch')).toBeVisible(); await at('orders-dispatch');
  await showOrdersSection(page, 'store'); await expect(page.getByTestId('store-stock')).toBeVisible(); await at('orders-store');
  await goTab(page, 'today'); await at('today');
  await page.getByTestId('weather-strip').click(); await at('weather-sheet'); await closeSheet(page);
  await page.getByTestId('loads-line').click(); await at('loads-sheet');
  await page.getByTestId('tomorrow-open').first().click(); await at('tomorrow-sheet'); await closeSheet(page);
  await page.getByTestId('spray-open').click(); await at('spray-form'); await leave(page);
  await page.getByTestId('harvest-open').click(); await at('harvest-form'); await page.getByTestId('harvest-cancel').click();
  await page.getByTestId('quick-open').click(); await at('quick-add');
  await page.getByTestId('quick-observe').click(); await at('observe-form'); await leave(page);

  await goTab(page, 'crops'); await page.getByTestId('crop-open').first().click(); await at('crop-detail');
  await page.getByTestId('crop-guide-open').first().click(); await at('crop-guide'); await closeSheet(page); await leave(page);
  await goTab(page, 'parcels'); await page.getByTestId('parcel-open').first().click(); await at('parcel-detail');
  await page.getByTestId('detail-weather').click(); await at('parcel-weather-sheet'); await closeSheet(page); await leave(page);
  await goTab(page, 'stock'); await page.getByTestId('product-source-open').first().click(); await at('product-sheet'); await closeSheet(page);

  await goTab(page, 'more'); await openWorkerView(page); await expect(page.getByTestId('worker-app')).toBeVisible();
  for (const tab of ['jobs', 'harvest', 'observe'] as const) { await workerView(page, tab); await at(`worker-${tab}`); }

  // every screen in the tour was reached; an unreachable one fails here instead of passing silently
  expect(visited).toEqual(['orders-klouves', 'orders', 'orders-dispatch', 'orders-store', 'today', 'weather-sheet', 'loads-sheet', 'tomorrow-sheet', 'spray-form', 'harvest-form', 'quick-add', 'observe-form', 'crop-detail', 'crop-guide', 'parcel-detail', 'parcel-weather-sheet', 'product-sheet', 'worker-jobs', 'worker-harvest', 'worker-observe']);
  const active = Object.keys(KNOWN).filter((k) => KNOWN[k]!.browsers.includes(browserName));   // the exceptions of THIS browser: in the other one the list is empty for them and they must not fail
  const unlisted = seen.filter((f) => !active.some((k) => f.startsWith(k)));
  const stale = active.filter((k) => !seen.some((f) => f.startsWith(k)));
  expect(unlisted).toEqual([]);
  expect(stale, 'listed exceptions that no longer fail: delete them').toEqual([]);
  expect(errors).toEqual([]);
});

// escape attempt: a sub-bar button in the worker app and a text under 14 px must both be caught by the audit
test('the tour audit catches a small worker target and small text', async ({ page }) => {
  await iphone(page);
  await page.getByTestId('empty-state').locator('button').nth(1).click();
  await expect(page.getByTestId('demo-banner')).toBeVisible();      // hata-115: the Demo load has finished (a farm switch closes an open sheet and rebuilds the screen)
  await goTab(page, 'more'); await openWorkerView(page);
  await expect(page.getByTestId('worker-app')).toBeVisible();
  await page.getByTestId('worker-app').evaluate((app) => {
    const b = document.createElement('button'); b.dataset.testid = 'smuggled'; b.textContent = 'x'; b.style.cssText = 'min-height:0;height:60px;width:80px';
    const s = document.createElement('span'); s.dataset.testid = 'tiny'; s.textContent = 'tiny text'; s.style.fontSize = '11px';
    app.append(b, s);
  });
  const found = await audit(page, 'smuggled');
  expect(found.some((f) => f.includes('target smuggled') && f.includes('min 72'))).toBe(true);
  expect(found.some((f) => f.includes('font tiny'))).toBe(true);
});
