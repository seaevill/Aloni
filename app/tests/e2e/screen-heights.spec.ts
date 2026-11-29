import { readFileSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';
import { iphone } from './helpers/iphone';
import { goTab, openSettings } from './helpers/tabs';
import { fixClock } from './helpers/clock';
import { overBudget, type BudgetFile, type Measured } from '../helpers/screen-budget';

// dv-1, the screen-height ratchet: with the full-season Demo at 375×812 the page height and the top of the named sections of six screens are measured and compared with the committed
// budget (tests/fixtures/screen-heights.json). More than 2 % growth is red. A budget only goes down; raising one needs a «screen-heights: <key>» line in docs/DECISIONS.md (unit test).
// The clock is fixed: the Demo season and the job counts follow the date, so a moving clock would move the numbers. Chromium (local) and WebKit (CI) lay text out differently: each has its own budget.
const FILE = JSON.parse(readFileSync(new URL('../fixtures/screen-heights.json', import.meta.url), 'utf8')) as BudgetFile;
const PRINT = process.env.SCREEN_HEIGHTS_PRINT === '1';   // prints the measured JSON to paste into the budget file (first run of a new browser, or after a slice lowered a number)

const SECTIONS: Record<string, string[]> = {
  today: ['rei-today', 'weather-strip', 'cut-today', 'job-open', 'tomorrow', 'today-kpis', 'history-open'],
  crop: ['crop-sketch', 'fert-plan', 'crop-weather', 'crop-pace-wrap', 'year-compare', 'crop-guide-open', 'detail-lastspray', 'crop-plantings'],
  parcel: ['detail-key', 'detail-planting', 'fieldwork', 'parcel-yield', 'detail-spray', 'timeline', 'analysis-open'],
  more: ['open-register', 'open-stock', 'open-settings', 'open-info'],
  stock: ['stock-filters', 'product', 'product-add'],
  worker: ['worker-data', 'worker-job', 'worker-board', 'worker-exit'],
};

/** Waits until the page stops growing (images, lazy screens), then returns its height and the top of the FIRST element of each named section, from the top of the page. */
async function measure(page: Page, screen: string): Promise<Measured> {
  let last = -1; let still = 0;
  for (let i = 0; i < 40 && still < 3; i++) {
    const h = await page.evaluate(() => document.documentElement.scrollHeight);
    still = h === last ? still + 1 : 0; last = h;
    await page.waitForTimeout(150);
  }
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
  await page.getByTestId('demo-season-load').click();
  await expect(page.getByTestId('demo-banner')).toBeVisible();
}

async function allScreens(page: Page, extraToday = 0): Promise<Measured> {
  const got: Measured = {};
  await page.locator('nav.tabs [data-tab="today"]').click();
  await expect(page.getByTestId('cut-today')).toBeVisible();
  if (extraToday) await page.evaluate((px) => { const d = document.createElement('div'); d.style.height = `${px}px`; document.querySelector('main')!.appendChild(d); }, extraToday);
  Object.assign(got, await measure(page, 'today'));
  await goTab(page, 'crops');
  await page.getByTestId('crop-open').filter({ hasText: 'Σπανάκι' }).first().click();
  await expect(page.getByTestId('crop-detail')).toBeVisible();
  Object.assign(got, await measure(page, 'crop'));
  await goTab(page, 'parcels');
  await page.getByTestId('parcel-open').filter({ hasText: 'Πευκάκια' }).first().click();
  await expect(page.getByTestId('parcel-detail')).toBeVisible();
  Object.assign(got, await measure(page, 'parcel'));
  await goTab(page, 'more');
  await expect(page.getByTestId('more-menu')).toBeVisible();
  Object.assign(got, await measure(page, 'more'));
  await goTab(page, 'stock');
  await expect(page.getByTestId('product').first()).toBeVisible();
  Object.assign(got, await measure(page, 'stock'));
  await goTab(page, 'more');
  await page.getByTestId('open-worker-view').click();
  await page.getByRole('button', { name: 'Νίκος' }).click();
  await expect(page.getByTestId('worker-app')).toBeVisible();
  Object.assign(got, await measure(page, 'worker'));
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

test('escape attempt: 100 px added to Σήμερα turns the guard red', async ({ page, browserName }) => {
  test.setTimeout(120_000);
  await seasonDemo(page);
  const grown = await allScreens(page, 100);
  const entry = FILE.browsers[browserName];
  expect(entry, `no budget for ${browserName}`).toBeTruthy();
  const bad = overBudget(grown, entry!.budget, FILE.tolerance);
  expect(bad.some((b) => b.startsWith('today.height')), `the added 100 px must be caught: ${JSON.stringify(bad)}`).toBe(true);
});
