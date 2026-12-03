import { expect, test, type Page } from '@playwright/test';
import { fixClock } from './helpers/clock';
import { iphone } from './helpers/iphone';
import { goTab, openSettings } from './helpers/tabs';
import { loadDemoAndSettle } from './helpers/demo';
import { closeSheetAndSettle } from './helpers/sheet';

// hata-132 (safety rule 1): the waiting-period sheet and the field and crop pages drew «free» / «no waiting period» from `rows ?? []` when the phone could not READ the spray rows, their planting links or the label values.
// Like hata-128..131 the browser refuses every read of ONE table, from the test side only (the app has no hook); the screens must say «άγνωστο» (the existing wording), never «free». Every test first checks that a SUCCESSFUL read says no «άγνωστο».
test.describe.configure({ retries: 0 });   // a safety test is never retried
test.use({ viewport: { width: 375, height: 812 }, serviceWorkers: 'block' });

const BREAK = (table: string) => `(() => {
  const bad = (self) => { const n = (self.objectStore ? self.objectStore.name : self.name); if ((window.__breakRead || sessionStorage.getItem('__breakRead') === '1') && n === ${JSON.stringify(table)}) throw new DOMException('read refused by the test', 'UnknownError'); };
  for (const [proto, names] of [[IDBIndex.prototype, ['getAll', 'openCursor', 'openKeyCursor', 'get', 'count']], [IDBObjectStore.prototype, ['getAll', 'openCursor', 'get', 'count']]]) {
    for (const m of names) { const orig = proto[m]; proto[m] = function (...a) { bad(this); return orig.apply(this, a); }; }
  }
})();`;
const TABLES = ['job_spray', 'job_plantings', 'label_uses'];
const brk = (page: Page): Promise<void> => page.evaluate(() => { (window as unknown as { __breakRead: boolean }).__breakRead = true; sessionStorage.setItem('__breakRead', '1'); });

async function seasonDemo(page: Page, table: string): Promise<void> {
  await page.addInitScript(BREAK(table));
  await fixClock(page);
  await iphone(page);
  await openSettings(page);
  await loadDemoAndSettle(page, 'demo-season-load');
}
/** every element of the locator, one by one (a failure names the index) */
async function each(loc: ReturnType<Page['getByTestId']>, check: (i: number) => Promise<void>): Promise<void> {
  await expect(loc.first()).toBeVisible();   // the screen has finished reading before the elements are counted
  const n = await loc.count(); expect(n, 'at least one element to check').toBeGreaterThan(0);
  for (let i = 0; i < n; i += 1) await check(i);
}

for (const table of TABLES) {
  test.describe(`${table} unreadable`, () => {
    test('Χωράφια: no field is «free»; the cards, the count line and the field page say «άγνωστο»', async ({ page }) => {
      await seasonDemo(page, table);
      await goTab(page, 'parcels');
      await expect(page.getByTestId('parcel-open').first()).toBeVisible();
      expect(await page.getByTestId('parcel-open').evaluateAll((els) => els.filter((e) => e.getAttribute('data-wait') === 'unknown').length), 'control: the readable Demo has a field that is not unknown').toBeLessThan(await page.getByTestId('parcel-open').count());
      await expect(page.getByTestId('parcels-free')).not.toContainText('άγνωστο');   // control
      await brk(page);
      await goTab(page, 'more'); await goTab(page, 'parcels');
      await each(page.getByTestId('parcel-open'), async (i) => { await expect(page.getByTestId('parcel-open').nth(i), 'parcel ' + i).toHaveAttribute('data-wait', 'unknown'); await expect(page.getByTestId('parcel-wait').nth(i)).toContainText('άγνωστο'); await expect(page.getByTestId('parcel-wait').nth(i)).not.toContainText('Χωρίς ψεκασμό'); });
      await expect(page.getByTestId('parcels-free')).toContainText('άγνωστο');
      await page.getByTestId('parcel-open').first().click();
      await expect(page.getByTestId('detail-cut')).toContainText('άγνωστο');
      await expect(page.getByTestId('detail-cut')).not.toContainText('ελεύθερη');
      await expect(page.getByTestId('detail-cut-mixed')).toHaveCount(0);
    });

    test('Φυτά: no crop chip says «ready»; the crop page counts no planting as free and names the unknown ones', async ({ page }) => {
      await seasonDemo(page, table);
      await goTab(page, 'crops');
      await expect(page.getByTestId('crop-open').first()).toBeVisible();
      const chips = page.getByTestId('crop-open').locator('.ds-chip');
      expect((await chips.allInnerTexts()).some((x) => !x.includes('Άγνωστη αναμονή')), 'control: the readable Demo has a crop whose wait is known').toBe(true);
      await page.getByTestId('crop-open').filter({ hasText: 'Χωρίς αναμονή' }).first().click();
      await expect(page.getByTestId('crop-status')).toContainText('Για κοπή:');   // control: a crop whose wait is known counts its free plantings and names no unknown one
      await expect(page.getByTestId('crop-status')).not.toContainText('Άγνωστη αναμονή');
      await page.getByTestId('detail-back').click();
      await brk(page);
      await goTab(page, 'more'); await goTab(page, 'crops');
      await each(chips, async (i) => { await expect(chips.nth(i), 'chip ' + i).toHaveText(/Άγνωστη αναμονή|Χωρίς φύτευση/); });   // a crop with a planting is unknown; a crop with none says so
      await page.getByTestId('crop-open').first().click();
      await expect(page.getByTestId('crop-status')).toContainText('Για κοπή: — άγνωστο από');
      await expect(page.getByTestId('crop-status')).toContainText('Άγνωστη αναμονή');
      await each(page.getByTestId('planting-wait'), async (i) => { await expect(page.getByTestId('planting-wait').nth(i)).toContainText('άγνωστο'); });
    });

    test('«Αναμονή» sheet (from the cut card): says «unknown», no «over» chip, no «not sprayed»', async ({ page }) => {
      await seasonDemo(page, table);
      await page.getByTestId('cut-held-group').locator('summary').click();   // the waiting and unknown rows sit behind one fold while free ones exist
      const waiting = page.locator('[data-testid="cut"][data-state="from"]:visible');   // a card with a running wait (the free ones have no sheet)
      await expect(waiting.first()).toBeVisible();
      await waiting.first().click();
      await expect(page.getByTestId('sheet-wait')).toBeVisible();
      await expect(page.getByTestId('sheet-wait')).not.toContainText('Αναμονή: άγνωστη');   // control: the readable Demo's first cut card is not an unknown wait
      await page.getByTestId('sheet-wait').getByRole('button').first().click();
      await brk(page);
      await goTab(page, 'more'); await goTab(page, 'today');
      await expect(page.getByTestId('cut').first()).toBeVisible();
      await expect(page.getByTestId('cut').first()).toHaveAttribute('data-state', 'unknown');
      await page.getByTestId('cut').first().click();
      const sheet = page.getByTestId('sheet-wait');
      await expect(sheet).toBeVisible();
      await expect(sheet.locator('.ds-chip')).toContainText('Αναμονή: άγνωστη');
      await expect(sheet).not.toContainText('δεν έχει ψεκαστεί');
      await expect(sheet).not.toContainText('Η αναμονή τελείωσε');
    });

    test('Σήμερα: the red «urgent» line opens the wait sheet with «άγνωστη» (not the history)', async ({ page }) => {
      await seasonDemo(page, table);
      await brk(page);
      await goTab(page, 'more'); await goTab(page, 'today');
      await expect(page.getByTestId('urgent')).toBeVisible();
      await page.getByTestId('urgent-action').click();
      await expect(page.getByTestId('sheet-wait')).toBeVisible();
      await expect(page.getByTestId('sheet-wait').locator('.ds-chip')).toContainText('Αναμονή: άγνωστη');
    });
  });
}

test('field sheet (from the fields list): the cut line says «άγνωστο» when job_spray is unreadable', async ({ page }) => {
  await seasonDemo(page, 'job_spray');
  const open = async () => { await expect(page.getByTestId('kpi-parcels')).toBeVisible(); await page.getByTestId('kpi-parcels').click(); await page.getByTestId('sheet-parcels').locator('button.ds-row').first().click(); await expect(page.getByTestId('sheet-parcel')).toBeVisible(); };
  await goTab(page, 'parcels');
  await open();
  await expect(page.getByTestId('parcel-sheet-cut')).not.toContainText('άγνωστο');   // control
  await page.getByTestId('sheet-close').click(); await closeSheetAndSettle(page);   // field sheet -> list -> the tab
  await brk(page);
  await goTab(page, 'today'); await goTab(page, 'parcels');
  await open();
  await expect(page.getByTestId('parcel-sheet-cut')).toContainText('άγνωστο');
  await expect(page.getByTestId('parcel-sheet-rei')).toContainText('άγνωστο');
});
