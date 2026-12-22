import { expect, test, type Page } from '@playwright/test';
import { fixClock } from './helpers/clock';
import { iphone } from './helpers/iphone';
import { goTab, openSettings, openWorkerView } from './helpers/tabs';
import { loadDemoAndSettle } from './helpers/demo';
import { openCutList } from './helpers/cut-list';

// hata-130 (safety rule 1): Σήμερα and the worker's page drew the cut lines and the re-entry (REI) lines from `rows ?? []`. When the phone could not READ the spray rows, their planting links or the
// label values, every field looked «free to cut» and no re-entry line was drawn at all. Like hata-128/129 this makes the browser refuse every read of ONE table, from the test side only
// (the app has no hook), and asks for the existing «άγνωστο» wording instead of a free planting or a missing line.
test.describe.configure({ retries: 0 });   // a safety test is never retried
test.use({ viewport: { width: 375, height: 812 }, serviceWorkers: 'block' });

const BREAK = (table: string) => `(() => {
  const bad = (self) => { const n = (self.objectStore ? self.objectStore.name : self.name); if ((window.__breakRead || sessionStorage.getItem('__breakRead') === '1') && n === ${JSON.stringify(table)}) throw new DOMException('read refused by the test', 'UnknownError'); };
  for (const [proto, names] of [[IDBIndex.prototype, ['getAll', 'openCursor', 'openKeyCursor', 'get', 'count']], [IDBObjectStore.prototype, ['getAll', 'openCursor', 'get', 'count']]]) {
    for (const m of names) { const orig = proto[m]; proto[m] = function (...a) { bad(this); return orig.apply(this, a); }; }
  }
})();`;
const TABLES = ['job_spray', 'job_plantings', 'label_uses'];
const brk = (page: Page): Promise<void> => page.evaluate(() => { (window as unknown as { __breakRead: boolean }).__breakRead = true; sessionStorage.setItem('__breakRead', '1'); });   // the session flag survives a reload

async function seasonDemo(page: Page, table: string, url = '/'): Promise<void> {
  await page.addInitScript(BREAK(table));
  await fixClock(page);
  await iphone(page);
  if (url !== '/') await page.goto(url);
  await openSettings(page);
  await loadDemoAndSettle(page, 'demo-season-load');
}

for (const table of TABLES) {
  test(`Σήμερα A: an unreadable ${table} table draws no free planting and a re-entry line «άγνωστο» for every field`, async ({ page }) => {
    await seasonDemo(page, table);
    await expect(page.getByTestId('rei-line').first()).toBeVisible();   // control: with every table readable the Demo already has a re-entry line
    await expect(page.getByTestId('rei-line').first()).not.toContainText('άγνωστο');
    await expect(page.getByTestId('num-cut').locator('strong')).not.toContainText('άγνωστο');   // hata-131 control: a readable table gives a number
    await brk(page);
    await goTab(page, 'more'); await goTab(page, 'today');
    await expect(page.getByTestId('cut-today')).toBeVisible();
    await expect((await openCutList(page)).getByTestId('cut').first()).toBeVisible();
    const rows = page.getByTestId('cut');   // the whole page: the list's rows and any row still on Σήμερα
    for (let i = 0; i < await rows.count(); i += 1) await expect(rows.nth(i), 'cut row ' + i).not.toHaveAttribute('data-state', 'free');
    await expect(page.getByTestId('cut-line').filter({ hasText: 'ελεύθερη' })).toHaveCount(0);
    await expect(page.getByTestId('num-cut').locator('strong')).toHaveText('— άγνωστο');   // hata-131: «0» would read as «nothing to cut»
    const rei = page.getByTestId('rei-line');
    await expect(rei.first()).toBeVisible();
    for (let i = 0; i < await rei.count(); i += 1) { await expect(rei.nth(i), 'rei line ' + i).toContainText('Επανείσοδος: άγνωστο'); await expect(rei.nth(i)).toHaveAttribute('data-state', 'unknown'); }
  });

  test(`Σήμερα B: an unreadable ${table} table draws no free planting and the re-entry lines say «άγνωστο»`, async ({ page }) => {
    await seasonDemo(page, table, '/?today=b');
    await page.locator('nav.tabs [data-tab="today"]').click();
    await expect(page.getByTestId('b-ledger')).toBeVisible();
    await expect(page.getByTestId('b-rei').first()).not.toContainText('άγνωστο');   // control
    await expect(page.getByTestId('b-nowait').locator('.b-num')).not.toContainText('άγνωστο');   // hata-131 control: a readable table gives a number
    await brk(page);
    await page.reload();   // B stays mounted across the tabs: a reload makes it read again with the table refused from the first read
    await expect(page.getByTestId('b-ledger')).toBeVisible();
    await expect(page.getByTestId('b-unknown').first()).toBeVisible();
    await expect(page.getByTestId('b-nowait').locator('.b-num')).toHaveText('— άγνωστο');   // hata-131: «0» would read as «nothing to cut»
    const rei = page.getByTestId('b-rei');
    await expect(rei.first()).toBeVisible();
    for (let i = 0; i < await rei.count(); i += 1) { await expect(rei.nth(i), 'b rei ' + i).toContainText('Επανείσοδος: άγνωστο'); await expect(rei.nth(i)).toHaveAttribute('data-state', 'unknown'); }
  });
}

test('the cut sheet («Κοπή σήμερα») lists no planting as free when job_spray is unreadable', async ({ page }) => {
  await seasonDemo(page, 'job_spray');
  await brk(page);
  await goTab(page, 'more'); await goTab(page, 'today');
  await page.getByTestId('num-cut').click();
  await expect(page.getByTestId('sheet-cut')).toBeVisible();
  await expect(page.getByTestId('sheet-cut').getByTestId('sheet-group').first(), 'the sheet draws its frame first and its groups when the reads answer (hata-132: a one-shot snapshot of the headings was empty in CI)').toBeVisible();
  const heads = await page.getByTestId('sheet-cut').getByTestId('sheet-group').locator('h3').allInnerTexts();
  expect(heads.some((h) => h.includes('Χωρίς αναμονή')), 'no «free» group in the sheet').toBe(false);
  expect(heads.length, 'the planting rows are drawn (unknown is an answer, not a blank sheet)').toBeGreaterThan(0);
});

test('worker: an unreadable job_spray table makes the re-entry line «άγνωστο» (the line is not missing)', async ({ page }) => {
  await seasonDemo(page, 'job_spray');
  await brk(page);   // set before the worker view opens (it has no tab bar to remount from); hata-65 and worker-rei cover the readable case
  await goTab(page, 'more'); await openWorkerView(page); await page.getByRole('button', { name: 'Νίκος' }).click();
  await expect(page.getByTestId('worker-app')).toBeVisible();
  const lines = page.getByTestId('worker-rei-line');
  await expect(lines.first()).toBeVisible();
  for (let i = 0; i < await lines.count(); i += 1) { await expect(lines.nth(i), 'worker line ' + i).toContainText('Επανείσοδος: άγνωστο'); await expect(lines.nth(i)).toHaveAttribute('data-state', 'unknown'); }
});

test('worker: control (hata-132): with every table readable the worker\'s re-entry line is not «άγνωστο»', async ({ page }) => {
  await seasonDemo(page, 'job_spray');   // the same page, the refusal not switched on (no brk)
  await goTab(page, 'more'); await openWorkerView(page); await page.getByRole('button', { name: 'Νίκος' }).click();
  await expect(page.getByTestId('worker-app')).toBeVisible();
  const lines = page.getByTestId('worker-rei-line');
  await expect(lines.first()).toBeVisible();
  for (let i = 0; i < await lines.count(); i += 1) await expect(lines.nth(i), 'worker line ' + i).not.toContainText('άγνωστο');
});
