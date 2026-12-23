import { expect, test, type Page } from '@playwright/test';
import { fixClock } from './helpers/clock';
import { iphone } from './helpers/iphone';
import { goTab, openSettings } from './helpers/tabs';
import { loadDemoAndSettle } from './helpers/demo';

// hata-135 (resilience): when the phone could not READ one of the five tables Σήμερα is built from (parcels, plantings, products, stock_lots, crops) the screen showed only the error band
// and NO record buttons: the farmer could not log a spray, a cut, a job or an observation at all. A table the phone could not read must not take the whole screen with it.
// Like hata-128..132 the browser refuses every read of ONE table, from the test side only (the app has no hook). The error band stays, the record buttons stay, nothing is drawn «free».
test.describe.configure({ retries: 0 });   // a resilience test is never retried
test.use({ viewport: { width: 375, height: 812 }, serviceWorkers: 'block' });

const BREAK = (table: string) => `(() => {
  const bad = (self) => { const n = (self.objectStore ? self.objectStore.name : self.name); if (sessionStorage.getItem('__breakRead') === '1' && n === ${JSON.stringify(table)}) throw new DOMException('read refused by the test', 'UnknownError'); };
  for (const [proto, names] of [[IDBIndex.prototype, ['getAll', 'openCursor', 'openKeyCursor', 'get', 'count']], [IDBObjectStore.prototype, ['getAll', 'openCursor', 'get', 'count']]]) {
    for (const m of names) { const orig = proto[m]; proto[m] = function (...a) { bad(this); return orig.apply(this, a); }; }
  }
})();`;
const TABLES = ['crops', 'plantings', 'parcels', 'products', 'stock_lots'];
const NEEDS_CHIPS = ['crops', 'plantings', 'parcels'];   // the harvest chips are drawn from the plantings, their crops (names) and parcels

/** the Demo season is loaded while every read works; then ONE table stops answering and the app is opened again, as after a real read failure on the phone */
async function brokenAfterDemo(page: Page, table: string, broken = true): Promise<void> {
  await page.addInitScript(BREAK(table));
  await fixClock(page);
  await iphone(page);
  await openSettings(page);
  await loadDemoAndSettle(page, 'demo-season-load');
  if (!broken) return;
  await page.evaluate(() => sessionStorage.setItem('__breakRead', '1'));
  await page.reload();
  await expect(page.getByTestId('error-state')).toBeVisible();
}

test('control: with every table readable Σήμερα has its record buttons and no error band', async ({ page }) => {
  await brokenAfterDemo(page, 'crops', false);
  await expect(page.getByTestId('spray-open')).toBeVisible();
  await expect(page.getByTestId('harvest-open')).toBeVisible();
  await expect(page.getByTestId('error-state')).toHaveCount(0);
});

for (const table of TABLES) {
  test.describe(`${table} unreadable`, () => {
    test('Σήμερα keeps the error band AND the record buttons, and says nothing about the cut that it cannot know', async ({ page }) => {
      await brokenAfterDemo(page, table);
      await expect(page.getByTestId('spray-open')).toBeVisible();
      await expect(page.getByTestId('harvest-open')).toBeVisible();
      await expect(page.getByTestId('quick-open')).toBeVisible();
      await expect(page.getByTestId('history-open')).toBeVisible();
      await expect(page.getByTestId('cut-empty'), 'no «Χωρίς φύτευση» claim from a table that did not read').toHaveCount(0);
      await expect(page.getByTestId('cut-line'), 'no planting is drawn «free» from rows that did not read').toHaveCount(0);
      await expect(page.getByTestId('num-cut'), 'and no «N free» number either (rk-1 4c-2: the number is what Σήμερα says now)').toHaveCount(0);
    });

    test('every bottom-bar tab opens (nothing waits for ever) and the spray and harvest forms open', async ({ page }) => {
      await brokenAfterDemo(page, table);
      for (const id of ['crops', 'parcels', 'orders', 'more', 'today']) {
        await goTab(page, id);
        await expect(page.locator(`nav.tabs [data-tab="${id}"]`)).toHaveAttribute('aria-current', 'page');
      }
      await page.getByTestId('harvest-open').click();
      await expect(page.getByTestId('harvest-save')).toBeVisible();   // the form opens
      if (NEEDS_CHIPS.includes(table)) {   // the tables the cut chips are drawn from: every chip the farmer can still press says «άγνωστο» and no cut can be saved from it
        const chips = page.getByTestId('harvest-chip');
        const n = await chips.count();
        for (let i = 0; i < n; i += 1) { if (await chips.nth(i).isDisabled()) continue; await expect(chips.nth(i), 'chip ' + i).toContainText('άγνωστη αναμονή'); }
        if (n > 0) {
          await page.locator('[data-testid="harvest-chip"]:not([disabled])').first().click();
          await expect(page.getByTestId('harvest-blocked')).toBeVisible();
          await expect(page.getByTestId('harvest-save')).toBeDisabled();
        }
      }
      await page.reload();   // (a picked chip makes the form «dirty»: the way out asks first; a reload is the plain way back)
      await expect(page.getByTestId('error-state')).toBeVisible();
      await page.getByTestId('spray-open').click();
      await expect(page.getByRole('heading', { name: 'Νέος ψεκασμός', level: 1 })).toBeVisible();   // the spray form opens
    });
  });
}
