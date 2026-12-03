import { expect, test, type Page } from '@playwright/test';
import { goTab, openSettings } from './helpers/tabs';
import { iphone } from './helpers/iphone';
import { fixClock } from './helpers/clock';
import { loadDemoAndSettle } from './helpers/demo';

// hata-128 (2026-12-03): when the phone could not READ the waiting-period tables (the spray rows, the rows that link a spray to a planting, or the label values), the harvest form
// treated them as EMPTY: every planting looked «free» and a cut could be recorded. Safety rule 1: a missing value is blocked / unknown, never a default. This test makes the
// browser refuse every read of ONE table (from the test side only: the app has no hook for it) and asks that no planting is drawn free and that no harvest can be saved.
test.describe.configure({ retries: 0 });   // a safety test is never retried
test.use({ viewport: { width: 375, height: 812 } });

const BREAK = (table: string) => `(() => {
  const bad = (self) => { const n = (self.objectStore ? self.objectStore.name : self.name); if (window.__breakRead && n === ${JSON.stringify(table)}) throw new DOMException('read refused by the test', 'UnknownError'); };
  for (const [proto, names] of [[IDBIndex.prototype, ['getAll', 'openCursor', 'openKeyCursor', 'get', 'count']], [IDBObjectStore.prototype, ['getAll', 'openCursor', 'get', 'count']]]) {
    for (const m of names) { const orig = proto[m]; proto[m] = function (...a) { bad(this); return orig.apply(this, a); }; }
  }
})();`;

async function demo(page: Page, table: string): Promise<void> {
  await page.addInitScript(BREAK(table));
  await fixClock(page, '2026-12-03T10:00:00Z');
  await iphone(page);
  await page.getByTestId('empty-state').locator('button').nth(1).click();
  await expect(page.getByTestId('today-counts')).toBeVisible();
}

async function noChipIsFree(page: Page): Promise<void> {
  const chips = page.getByTestId('harvest-chip');
  await expect(chips.first()).toBeVisible();
  const n = await chips.count();
  expect(n, 'the Demo has plantings').toBeGreaterThan(2);
  for (let i = 0; i < n; i += 1) {
    const chip = chips.nth(i);
    if (await chip.isDisabled()) continue;   // a planting that is only planned has nothing to cut
    await expect(chip, 'chip ' + i + ' is drawn locked and unknown').toContainText('άγνωστο');
    await expect(chip.locator('svg[data-icon="lock"]')).toHaveCount(1);
  }
}

for (const table of ['job_spray', 'job_plantings', 'label_uses']) {
  test(`owner: an unreadable ${table} table leaves every planting unknown and no harvest can be saved`, async ({ page }) => {
    await demo(page, table);
    await page.evaluate(() => { (window as unknown as { __breakRead: boolean }).__breakRead = true; });
    await page.getByTestId('harvest-open').click();
    await noChipIsFree(page);
    await page.locator('[data-testid="harvest-chip"]:not([disabled])').first().click();
    await page.getByTestId('harvest-crates').fill('2');
    await page.getByTestId('harvest-cutby-option').first().click();
    await page.getByTestId('harvest-dest-store').click();
    await expect(page.getByTestId('harvest-blocked')).toBeVisible();
    await expect(page.getByTestId('harvest-save')).toBeDisabled();
  });
}

test('worker: an unreadable job_spray table leaves every planting unknown on the worker harvest screen', async ({ page }) => {
  await demo(page, 'job_spray');
  await goTab(page, 'more');
  await page.getByTestId('open-worker-view').click();
  await page.evaluate(() => { (window as unknown as { __breakRead: boolean }).__breakRead = true; });
  await page.getByTestId('worker-tab-harvest').click();
  await noChipIsFree(page);
});

test('worker jobs: an unreadable job_spray table locks every job as «unknown» (no «done» that looks free)', async ({ page }) => {
  await page.addInitScript(BREAK('job_spray'));
  await page.setViewportSize({ width: 375, height: 812 });
  await fixClock(page);
  await iphone(page);
  await openSettings(page);
  await loadDemoAndSettle(page, 'demo-season-load');
  await page.evaluate(() => { (window as unknown as { __breakRead: boolean }).__breakRead = true; });
  await goTab(page, 'more');
  await page.getByTestId('open-worker-view').click();
  await page.getByRole('button', { name: 'Νίκος' }).click();
  const jobs = page.getByTestId('worker-job');
  await expect(jobs.first()).toBeVisible();
  const n = await jobs.count();
  for (let i = 0; i < n; i += 1) await expect(jobs.nth(i).getByTestId('worker-lock'), 'job ' + i + ' is locked').toHaveCount(1);
});
