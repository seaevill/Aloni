import { expect, test, type Locator, type Page } from '@playwright/test';
import { iphone } from './helpers/iphone';
import { fixClock } from './helpers/clock';
import { closeSheetAndSettle, settleBacks, trackBacks } from './helpers/sheet';
import { openSettings } from './helpers/tabs';
import { setup } from './helpers/farm';
import { loadDemoAndSettle } from './helpers/demo';
import { boxAtRest } from './helpers/settle';

// hata-47: two more lists that looked tappable and opened nothing (hata-46 found the same in the crop sheet).
// (1) The fields listed in «Χωράφια N» (the parcels sheet) are real buttons that open the field's own sheet; Back returns to the list.
// (2) The planting rows (crop + field) of a job's sheet are real buttons that open the planting sheet; Back returns to THAT JOB, not to Σήμερα.
// Every tappable row is at least 44 px and has a chevron. Nothing here leaves the tab the farmer is on.
type L = 'el' | 'tr' | 'en';
const UNIT = { el: 'στρ.', tr: 'dönüm', en: 'str.' } as const;

async function demo(page: Page, lang: L, season = false): Promise<void> {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.addInitScript((l) => { try { localStorage.setItem('lang', l); } catch { /* ignore */ } }, lang);
  await fixClock(page);
  await iphone(page);
  if (season) {      // the season Demo has jobs planned on plantings
    await openSettings(page);
    await loadDemoAndSettle(page, 'demo-season-load');
    await expect(page.getByTestId('demo-banner')).toBeVisible();
    await page.locator('nav.tabs [data-tab="today"]').click();
  } else await page.getByTestId('empty-state').locator('button').nth(1).click();
  await expect(page.getByTestId('today-counts')).toBeVisible();
}

async function tapRows(rows: Locator): Promise<number> {
  await expect(rows.first()).toBeVisible();
  const count = await rows.count();
  for (let i = 0; i < count; i += 1) {
    expect((await boxAtRest(rows.nth(i))).height, 'a tappable row is at least 44 px').toBeGreaterThanOrEqual(44);
    await expect(rows.nth(i).locator('.ds-row-chevron'), 'chevron like other tappable rows').toHaveCount(1);
  }
  return count;
}

async function openFields(page: Page): Promise<Locator> {
  await page.locator('nav.tabs [data-tab="parcels"]').click();
  await page.getByTestId('kpi-parcels').click();
  await expect(page.getByTestId('sheet-parcels')).toBeVisible();
  return page.getByTestId('sheet-parcels').locator('button.ds-row');
}

for (const lang of ['el', 'tr'] as const) {
  test(`${lang}: a field in the fields sheet opens that field; Back and close return to the list`, async ({ page }) => {
    await demo(page, lang);
    const rows = await openFields(page);
    const count = await tapRows(rows);
    expect(count).toBeGreaterThan(1);
    const name = (await rows.first().locator('.ds-row-title').innerText()).trim();
    await rows.first().click();
    const field = page.getByTestId('sheet-parcel');
    await expect(field).toBeVisible();
    await expect(page.getByTestId('sheet-parcels')).toHaveCount(0);
    await expect(field.locator('h2')).toHaveText(name);
    await expect(field.getByTestId('parcel-sheet-area')).toContainText(UNIT[lang]);
    await expect(page.locator('nav.tabs [data-tab="parcels"]')).toHaveAttribute('aria-current', 'page');   // the tab did not change
    await page.goBack();                                                // the browser's Back returns to the list
    await expect(page.getByTestId('sheet-parcels')).toBeVisible();
    await expect(page.getByTestId('sheet-parcel')).toHaveCount(0);
    await rows.nth(1).click();
    await expect(page.getByTestId('sheet-parcel')).toBeVisible();
    await page.getByTestId('sheet-close').click();                      // the close button too
    await expect(page.getByTestId('sheet-parcels')).toBeVisible();
    await closeSheetAndSettle(page);                                    // and one more close leaves for the tab
    await expect(page.getByTestId('kpi-parcels')).toBeVisible();
  });

  test(`${lang}: a planting row of a field opens the planting sheet; close returns to that field`, async ({ page }) => {
    await demo(page, lang);
    const rows = await openFields(page);
    await rows.first().click();                                           // the first Demo field has plantings (its list row names its crops)
    const field = page.getByTestId('sheet-parcel');
    const plantings = field.locator('button.ds-row');
    await tapRows(plantings);
    const name = (await field.locator('h2').innerText()).trim();
    await plantings.first().click();
    await expect(page.getByTestId('planting')).toBeVisible();
    await expect(page.getByTestId('planting').locator('h2')).toHaveText(name);
    await page.getByTestId('sheet-close').click();
    await expect(field).toBeVisible();                                    // back to the field, not to the crop sheet
    await expect(field.locator('h2')).toHaveText(name);
  });

  test(`${lang}: a planting row of a job opens the planting sheet; Back and close return to the JOB`, async ({ page }) => {
    await demo(page, lang, true);
    await page.getByTestId('jobs-overdue').getByTestId('job-planned').first().click();
    const job = page.getByTestId('sheet-job');
    await expect(job).toBeVisible();
    const rows = job.locator('button.ds-row');
    await tapRows(rows);
    const field = (await rows.first().locator('.ds-row-meta').innerText()).trim();   // the crop is the heading, the field is the meta
    await rows.first().click();
    const planting = page.getByTestId('planting');
    await expect(planting).toBeVisible();
    await expect(page.getByTestId('sheet-job')).toHaveCount(0);
    await expect(planting.locator('h2')).toHaveText(field);
    await expect(planting.locator('p.muted').first()).toContainText(UNIT[lang]);
    await page.waitForFunction(() => (history.state as { aloni?: number } | null)?.aloni === 1);      // the sheet's own history entry is pushed a moment AFTER it is drawn (an effect after the paint): a Back before that leaves the app's entries
    await page.goBack();
    await expect(page.getByTestId('sheet-job')).toBeVisible();          // the job, not Σήμερα, not the crop sheet
    await expect(page.getByTestId('planting')).toHaveCount(0);
    await rows.first().click();
    await expect(page.getByTestId('planting')).toBeVisible();
    await page.getByTestId('sheet-close').click();
    await expect(page.getByTestId('sheet-job')).toBeVisible();
    await closeSheetAndSettle(page);
    await expect(page.getByTestId('today-counts')).toBeVisible();
  });
}

test('the field sheet address survives a reload; an id that does not exist says so', async ({ page }) => {
  await trackBacks(page);
  await demo(page, 'el');
  const rows = await openFields(page);
  await rows.first().click();
  const name = (await page.getByTestId('sheet-parcel').locator('h2').innerText()).trim();
  await expect.poll(() => page.evaluate(() => location.hash)).toMatch(/\/sheet\/parcel\/[A-Za-z0-9_-]+$/);
  await settleBacks(page);                                             // hata-109: a Back still on its way (the list sheet handing its entry over) would land on the reloaded page
  await page.reload();
  await expect(page.getByTestId('sheet-parcel').locator('h2')).toHaveText(name);
  await page.getByTestId('sheet-close').click();                       // to the list, then out: typing an address over an open sheet is read by its Back handler as a Back
  await expect(page.getByTestId('sheet-parcels')).toBeVisible();
  await closeSheetAndSettle(page);
  await settleBacks(page);                                             // hata-109: the Back the close asked for lands a moment later; landing AFTER the typed address it would put the old address back (the sheet-notfound never showed)
  // q-2n: a link to a field that does not exist is OPENED, as a farmer opens one (a new page load). Typing it into the open page and reloading failed twice in WebKit CI (main 00ee4e4): in WebKit the reloaded page can start
  // without the typed address (probe PR #1086: the address was written back 3 ms after it was typed, 1 of 40 runs; and a reload started with the address from BEFORE the typed one, 21 of 4200 reloads). A new load starts with the address it was given.
  await page.goto('about:blank');
  await page.goto('/#/demo/parcels/sheet/parcel/no-such-field');
  await expect(page.getByTestId('sheet-notfound')).toBeVisible();
  await page.getByTestId('sheet-close').click();
  await expect.poll(() => page.evaluate(() => location.hash)).not.toContain('/sheet/');
});

// Safety rule 4: sample data stays in the Demo. A prototype sketch (`sketch`: rect/poly) is drawn for a Demo field only; a real farm's field never shows one, in the field sheet or in the planting sheet.
test("a real farm's field sheet and planting sheet never draw a sample sketch", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await iphone(page);
  await setup(page, true);                                              // a real farm: one field («Κάτω Κάμπος») with a planting
  await page.evaluate(() => new Promise<void>((ok, bad) => {            // the row carries a sample sketch and no boundary
    const o = indexedDB.open('aloni'); o.onerror = () => bad(new Error('open'));
    o.onsuccess = () => {
      const tx = o.result.transaction('parcels', 'readwrite'); const st = tx.objectStore('parcels'); const all = st.getAll();
      tx.oncomplete = () => ok();
      all.onsuccess = () => { for (const p of all.result as Array<Record<string, unknown>>) st.put({ ...p, boundary: null, sketch: { shape: 'rect', rotation_deg: 12 } }); };
    };
  }));
  await page.reload();
  await page.locator('nav.tabs [data-tab="parcels"]').click();
  await page.getByTestId('kpi-parcels').click();
  await page.getByTestId('sheet-parcels').locator('button.ds-row').first().click();
  const field = page.getByTestId('sheet-parcel');
  await expect(field.locator('h2')).toHaveText('Κάτω Κάμπος');
  await expect(field.getByTestId('parcel-nosketch')).toBeVisible();
  await expect(field.getByTestId('parcel-sketch')).toHaveCount(0);
  await field.locator('button.ds-row').first().click();
  const planting = page.getByTestId('planting');
  await expect(planting).toBeVisible();
  await expect(planting.getByTestId('parcel-nosketch')).toBeVisible();
  await expect(planting.getByTestId('parcel-sketch')).toHaveCount(0);
});
