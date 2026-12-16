import { expect, test, type Page } from '@playwright/test';
import { fixClock } from './helpers/clock';
import { iphone } from './helpers/iphone';
import { goTab, openSettings } from './helpers/tabs';
import { loadDemoAndSettle } from './helpers/demo';

// hata-131 (safety rule 1): the spray form counted the earlier sprays of a product on a planting from `job_spray` rows. When the phone could not READ them the count was 0, so a label with a signed
// maximum looked untouched: no «over the maximum» reason was asked for. A table that could not be read is not an empty table: the count is unknown and the form asks for the reason, as when the maximum is passed.
// Like hata-128..130 the browser refuses every read of ONE table from the test side only (the app has no hook for it).
test.describe.configure({ retries: 0 });   // a safety test is never retried
test.use({ viewport: { width: 375, height: 812 }, serviceWorkers: 'block' });

const BREAK = (table: string) => `(() => {
  const bad = (self) => { const n = (self.objectStore ? self.objectStore.name : self.name); if ((window.__breakRead || sessionStorage.getItem('__breakRead') === '1') && n === ${JSON.stringify(table)}) throw new DOMException('read refused by the test', 'UnknownError'); };
  for (const [proto, names] of [[IDBIndex.prototype, ['getAll', 'openCursor', 'openKeyCursor', 'get', 'count']], [IDBObjectStore.prototype, ['getAll', 'openCursor', 'get', 'count']]]) {
    for (const m of names) { const orig = proto[m]; proto[m] = function (...a) { bad(this); return orig.apply(this, a); }; }
  }
})();`;
const brk = (page: Page): Promise<void> => page.evaluate(() => { (window as unknown as { __breakRead: boolean }).__breakRead = true; sessionStorage.setItem('__breakRead', '1'); });

/** Opens the spray form on the season Demo (the table named is refused from `broken` on), picks the first planting and then the first product whose label is signed. */
async function openSignedLabel(page: Page, table: string, broken: boolean): Promise<void> {
  await page.addInitScript(BREAK(table));
  await fixClock(page);
  await iphone(page);
  await openSettings(page);
  await loadDemoAndSettle(page, 'demo-season-load');
  await goTab(page, 'more'); await goTab(page, 'today');
  if (broken) await brk(page);
  await page.getByTestId('spray-open').click();
  const groups = page.locator('.spray-v2 .spray-choices');
  await groups.nth(0).locator('button').first().click();
  const products = groups.nth(1).locator('button');
  await expect(products.first()).toBeVisible();   // hata-132: count only once the choices are drawn
  const n = await products.count();
  for (let i = 0; i < n; i += 1) {
    if (await page.getByTestId('spray-sum-product').count()) await page.getByTestId('spray-sum-product').click();   // rk-4: a chosen product folds into one line; a tap on it opens the list again
    await products.nth(i).click();
    if (await page.locator('[data-testid="spray-label"] .badge.signed').count() > 0) return;
  }
  throw new Error('the Demo has no signed label for the first planting');
}

for (const table of ['job_spray', 'job_plantings']) {
  test(`control: with ${table} readable and no earlier spray, no reason for passing the maximum is asked for and nothing says «άγνωστο»`, async ({ page }) => {
    await openSignedLabel(page, table, false);
    await expect(page.getByTestId('spray-label')).toBeVisible();
    await expect(page.getByTestId('spray-over-reason')).toHaveCount(0);
    await expect(page.locator('.spray-v2')).not.toContainText('άγνωστο');
  });

  test(`an unreadable ${table} table never counts as zero earlier sprays: the reason for passing the maximum is asked for and a save without it is refused`, async ({ page }) => {
    await openSignedLabel(page, table, true);
    await expect(page.getByTestId('spray-over-reason')).toBeVisible();
    await page.getByTestId('spray-save').click();
    await expect(page.getByTestId('spray-over-error')).toBeVisible();
  });
}
