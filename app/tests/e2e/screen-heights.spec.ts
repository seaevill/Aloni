import { readFileSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';
import { iphone } from './helpers/iphone';
import { goTab, openSettings, openWorkerView } from './helpers/tabs';
import { fixClock } from './helpers/clock';
import { overBudget, type BudgetFile, type Measured } from '../helpers/screen-budget';
import { loadDemoAndSettle } from './helpers/demo';

// dv-1, the screen-height ratchet: with the full-season Demo at 375×812 the page height and the top of the named sections of seven screens are measured and compared with the committed
// budget (tests/fixtures/screen-heights.json). More than 2 % growth is red. A budget only goes down; raising one needs «screen-heights: <key> <old> → <new>» in docs/DECISIONS.md (unit test).
// The clock is fixed: the Demo season and the job counts follow the date, so a moving clock would move the numbers. Chromium (local) and WebKit (CI) lay text out differently: each has its own budget.
const FILE = JSON.parse(readFileSync(new URL('../fixtures/screen-heights.json', import.meta.url), 'utf8')) as BudgetFile;
const PRINT = process.env.SCREEN_HEIGHTS_PRINT === '1';   // prints the measured JSON to paste into the budget file (first run of a new browser, or after a slice lowered a number)

const SECTIONS: Record<string, string[]> = {
  today: ['rei-today', 'weather-strip', 'cut-today', 'loads-line', 'job-open', 'history-open'],
  crop: ['crop-plantings-list', 'detail-lastspray', 'crop-history', 'crop-tips-open', 'crop-guide-open'],
  parcel: ['detail-key', 'detail-planting', 'fieldwork', 'parcel-yield', 'timeline', 'analysis-open'],
  spray: ['spray-plantings', 'spray-dose', 'spray-save'],   // rk-4: the NEW spraying form, as opened (nothing chosen yet)
  more: ['open-register', 'open-stock', 'open-settings', 'open-info'],
  stock: ['stock-filters', 'product', 'product-add'],
  worker: ['worker-data', 'worker-job', 'worker-board', 'worker-exit'],
};

/** Waits until the screen is loaded: every section the committed budget lists for it is in the page (a screen's parts arrive with their own reads, after its root is shown), then the page stops growing.
 *  A height that merely stands still is not enough: a half-read screen stands still too, at the viewport's 812 px, where 100 px of padding disappear inside the minimum height (q-3h, crop). */
async function settle(page: Page, screen: string, browser: string): Promise<void> {
  const ids = Object.keys(FILE.browsers[browser]?.budget ?? {}).filter((k) => k.startsWith(`${screen}.`) && k !== `${screen}.height`).map((k) => k.slice(screen.length + 1));
  for (const id of ids) await expect(page.getByTestId(id).first(), `${screen}: the budgeted section ${id} never appeared`).toBeAttached();
  let last = -1; let still = 0;
  for (let i = 0; i < 40 && still < 3; i++) {
    const h = await page.evaluate(() => document.documentElement.scrollHeight);
    still = h === last ? still + 1 : 0; last = h;
    await page.waitForTimeout(150);
  }
}

/** The height of a settled screen and the top of the FIRST element of each named section, from the top of the page. */
async function measure(page: Page, screen: string): Promise<Measured> {
  return page.evaluate(({ screen, ids }) => {
    window.scrollTo(0, 0);
    const out: Record<string, number> = { [`${screen}.height`]: document.documentElement.scrollHeight };
    for (const id of ids) { const el = document.querySelector(`[data-testid="${id}"]`); if (el) out[`${screen}.${id}`] = Math.round(el.getBoundingClientRect().top + window.scrollY); }
    return out;
  }, { screen, ids: SECTIONS[screen]! });
}

async function seasonDemo(page: Page): Promise<void> {
  await page.setViewportSize({ width: 375, height: 812 });
  await fixClock(page);
  await iphone(page);
  await openSettings(page);
  await loadDemoAndSettle(page, 'demo-season-load');
  await expect(page.getByTestId('demo-banner')).toBeVisible();
}

/** Escape attempt only: appends `px` of empty height where the page really grows (the worker view lives in its own root, every other screen in <main>), after the screen has settled and before it is measured.
 *  Returns false when the page did not grow by `px` (the injection missed), so the test can name the screen instead of passing for the wrong reason. */
async function inject(page: Page, screen: string, px: number): Promise<boolean> {
  const leaked = await page.evaluate(() => document.querySelectorAll('[data-escape-pad]').length);
  if (leaked) throw new Error(`a pad from an earlier screen is still in the page before ${screen} (${leaked} left): the cleanup after each measurement is missing, so a pad would mask a loose budget`);
  return page.evaluate(({ screen, px }) => {
    const before = document.documentElement.scrollHeight;
    const host = document.querySelector(screen === 'worker' ? '[data-testid="worker-app"]' : 'main');
    if (!host) return false;
    const d = document.createElement('div'); d.dataset.escapePad = ''; d.style.height = `${px}px`; host.appendChild(d);
    return document.documentElement.scrollHeight >= before + px;
  }, { screen, px });
}

async function allScreens(page: Page, extra = 0, missed: string[] = []): Promise<Measured> {
  const got: Measured = {};
  // <main> outlives a tab switch and the pad is not Preact's, so it is taken out again after each measurement: every screen carries only its own 100 px.
  const browser = page.context().browser()!.browserType().name();
  const shot = async (screen: string) => {
    await settle(page, screen, browser);
    if (extra && !(await inject(page, screen, extra))) missed.push(screen);
    await settle(page, screen, browser);
    Object.assign(got, await measure(page, screen));
    await page.evaluate(() => document.querySelectorAll('[data-escape-pad]').forEach((n) => n.remove()));
  };
  await page.locator('nav.tabs [data-tab="today"]').click();
  await expect(page.getByTestId('cut-today')).toBeVisible();
  await shot('today');
  await page.getByTestId('spray-open').click();
  await expect(page.getByTestId('spray-plantings')).toBeVisible();
  await shot('spray');
  await page.getByTestId('spray-back').click();
  await expect(page.getByTestId('cut-today')).toBeVisible();
  await goTab(page, 'crops');
  await page.getByTestId('crop-open').filter({ hasText: 'Σπανάκι' }).first().click();
  await expect(page.getByTestId('crop-detail')).toBeVisible();
  await shot('crop');
  await goTab(page, 'parcels');
  await page.getByTestId('parcel-open').filter({ hasText: 'Πευκάκια' }).first().click();
  await expect(page.getByTestId('parcel-detail')).toBeVisible();
  await shot('parcel');
  await goTab(page, 'more');
  await expect(page.getByTestId('more-menu')).toBeVisible();
  await shot('more');
  await goTab(page, 'stock');
  await expect(page.getByTestId('product').first()).toBeVisible();
  await shot('stock');
  await goTab(page, 'more');
  await openWorkerView(page);
  await page.getByRole('button', { name: 'Νίκος' }).click();
  await expect(page.getByTestId('worker-app')).toBeVisible();
  await shot('worker');
  return got;
}

test('screen heights and section tops stay within 2 % of the committed budget', async ({ page, browserName }) => {
  test.setTimeout(120_000);
  await seasonDemo(page);
  const measured = await allScreens(page);
  if (PRINT) console.log(`SCREEN_HEIGHTS ${browserName} ${JSON.stringify(measured)}`);
  const entry = FILE.browsers[browserName];
  expect(entry, `no budget for ${browserName}: run with SCREEN_HEIGHTS_PRINT=1 and commit the printed numbers as baseline and budget\n${JSON.stringify(measured)}`).toBeTruthy();
  expect(overBudget(measured, entry!.budget, FILE.tolerance), `measured ${JSON.stringify(measured)}`).toEqual([]);
});

test('escape attempt: 100 px added to each of the seven screens turns every screen\'s height guard red', async ({ page, browserName }) => {
  test.setTimeout(120_000);
  await seasonDemo(page);
  const missed: string[] = [];
  const grown = await allScreens(page, 100, missed);
  expect(missed, `the 100 px did not grow the page on: ${missed.join(', ')} (the injection missed, nothing was tested there)`).toEqual([]);
  const entry = FILE.browsers[browserName];
  expect(entry, `no budget for ${browserName}`).toBeTruthy();
  const bad = overBudget(grown, entry!.budget, FILE.tolerance);
  const letThrough = Object.keys(SECTIONS).filter((screen) => !bad.some((b) => b.startsWith(`${screen}.height:`)));
  expect(letThrough, `the guard let 100 px through on: ${letThrough.join(', ')} (the ${browserName} budget for <screen>.height is too loose)\n${JSON.stringify(bad)}`).toEqual([]);
});
