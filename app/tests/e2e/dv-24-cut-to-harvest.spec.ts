import { expect, test, type Page } from '@playwright/test';
import { iphone } from './helpers/iphone';
import { goTab, openSettings } from './helpers/tabs';
import { fixClock } from './helpers/clock';
import { loadDemoAndSettle } from './helpers/demo';
import { rowsOf } from './helpers/refuse-write';
import { Count } from './helpers/tap-count';
import { closeCutList, openCutList } from './helpers/cut-list';

// dv-24 (PLAN §6 S15): every FREE row of the Κοπή block on Σήμερα has a «Κοπή» button that opens the harvest form with that planting already chosen. Waiting (PHI), re-entry (REI), unknown («άγνωστο») and planned
// plantings have no such button, and the form never preselects a planting that is not free at the moment it opens (a stale button, an unreadable table). The worker and the destination are still picked by hand.
test.describe.configure({ retries: 0 });   // a safety test is never retried
test.use({ viewport: { width: 375, height: 812 }, serviceWorkers: 'block' });

const BREAK = (table: string) => `(() => {
  const bad = (self) => { const n = (self.objectStore ? self.objectStore.name : self.name); if (sessionStorage.getItem('__breakRead') === '1' && n === ${JSON.stringify(table)}) throw new DOMException('read refused by the test', 'UnknownError'); };
  for (const [proto, names] of [[IDBIndex.prototype, ['getAll', 'openCursor', 'openKeyCursor', 'get', 'count']], [IDBObjectStore.prototype, ['getAll', 'openCursor', 'get', 'count']]]) {
    for (const m of names) { const orig = proto[m]; proto[m] = function (...a) { bad(this); return orig.apply(this, a); }; }
  }
})();`;

async function seasonDemo(page: Page, table?: string): Promise<void> {
  if (table) await page.addInitScript(BREAK(table));
  await fixClock(page);
  await iphone(page);
  await openSettings(page);
  await loadDemoAndSettle(page, 'demo-season-load');
  await goTab(page, 'today');
  await expect(page.getByTestId('cut-today')).toBeVisible();
  await expect((await openCutList(page)).getByTestId('cut').first()).toBeVisible();
}
// rows and buttons are the «Λίστα κοπής» sheet's (seasonDemo leaves it open)
const inList = (page: Page) => page.getByTestId('sheet-cut');
const freeRows = (page: Page) => inList(page).locator('[data-testid="cut"][data-state="free"]');
const goBtn = (page: Page) => inList(page).getByTestId('sheet-cut-harvest');
const pressedChips = (page: Page) => page.locator('[data-testid="harvest-chip"][aria-pressed="true"]');
/** The form for the first free row; returns the row's text so the test can compare it with what the form says it chose. */
const openFromFirstFreeRow = async (page: Page): Promise<{ crop: string; parcel: string }> => {
  const row = freeRows(page).first();
  const crop = (await row.locator('.field-head strong').innerText()).trim();
  const parcel = (await row.locator('.field-head .muted').innerText()).trim();
  await goBtn(page).first().click();
  await expect(page.getByTestId('harvest-save')).toBeVisible();
  return { crop, parcel };
};
// writes straight into the phone's database WITHOUT telling the screen: what is on Σήμερα stays as it was drawn (a stale button)
const clone = (page: Page, mutate: string): Promise<void> => page.evaluate((src) => new Promise<void>((ok, bad) => {
  const r = indexedDB.open('aloni');
  r.onerror = () => bad(new Error('open'));
  r.onsuccess = () => {
    const db = r.result; const fn = new Function('db', 'done', src) as (d: IDBDatabase, done: () => void) => void;
    fn(db, () => { db.close(); ok(); });
  };
}), mutate);

test('only a free row has «Κοπή»; held, re-entry and unknown rows have none, and the button is a real 56 px tap target', async ({ page }) => {
  await seasonDemo(page);
  const free = await freeRows(page).count();
  expect(free, 'the Demo has free rows').toBeGreaterThan(0);
  await expect(goBtn(page)).toHaveCount(free);
  await expect(goBtn(page).first()).toHaveText('Κοπή');
  expect((await goBtn(page).first().boundingBox())!.height).toBeGreaterThanOrEqual(56 - 0.1);   // WebKit/Chromium report 55.99997 for the sheet's button (same tolerance as rk-1-cut-sheet-harvest)
  const held = inList(page).locator('[data-testid="cut"]:not([data-state="free"])');   // waiting, unknown or under re-entry
  expect(await held.count(), 'the Demo has held rows').toBeGreaterThan(0);
  await expect(inList(page).locator('.cut-row > [data-testid="cut"]:not([data-state="free"])')).toHaveCount(0);
  for (let i = 0; i < await held.count(); i += 1) await expect(held.nth(i).locator('xpath=..').getByTestId('sheet-cut-harvest'), 'held row ' + i).toHaveCount(0);
  for (let i = 0; i < await goBtn(page).count(); i += 1) await expect(goBtn(page).nth(i).locator('xpath=..').getByTestId('cut'), 'button ' + i).toHaveAttribute('data-state', 'free');
});

test('«Κοπή» opens the harvest form with exactly that planting chosen; the worker and the destination stay unchosen and the record keeps what was picked', async ({ page }) => {
  await seasonDemo(page);
  const { crop, parcel } = await openFromFirstFreeRow(page);
  await expect(pressedChips(page)).toHaveCount(1);
  await expect(page.getByTestId('harvest-chosen')).toContainText(crop);
  await expect(page.getByTestId('harvest-chosen')).toContainText(parcel);
  await expect(page.locator('[data-testid="harvest-cutby-option"][aria-pressed="true"]'), 'no default worker').toHaveCount(0);
  await expect(page.locator('[data-testid="harvest-dest"] [aria-pressed="true"]'), 'no default destination').toHaveCount(0);
  const before = (await rowsOf(page, 'job_harvest')).length;
  await page.getByTestId('harvest-crates').fill('7');
  await page.getByTestId('harvest-save').click();   // no worker and no destination: nothing is written
  await expect(page.getByTestId('harvest-cutby-error')).toBeVisible();
  expect((await rowsOf(page, 'job_harvest')).length).toBe(before);
  await page.getByTestId('harvest-cutby-option').first().click();
  await page.getByTestId('harvest-dest-store').click();
  await page.locator('main button', { hasText: /^Καταγραφή$/ }).click();
  await expect(page.getByTestId('harvest-saved')).toBeVisible();
  const rows = await rowsOf<{ planting_id: string; crates_str: string }>(page, 'job_harvest');
  expect(rows.length).toBe(before + 1);
  expect(rows.filter((r) => r.crates_str === '7').length).toBe(1);
});

test('the owner records a harvest in at most 6 taps from the cut row (the old way is one more than that)', async ({ page }) => {
  await seasonDemo(page);
  await closeCutList(page);
  const c = new Count(page);
  await c.tap(page.getByTestId('cut-harvest').first());   // a task cost counted FROM Σήμερα: it stays on Σήμερα's row until the first-screen contract moves
  await c.type(page.getByTestId('harvest-crates'), '12');
  await c.tap(page.getByTestId('harvest-cutby-option').first(), true);
  await c.tap(page.getByTestId('harvest-dest-store'), true);
  await c.tap(page.locator('main button', { hasText: /^Καταγραφή$/ }));
  await expect(page.getByTestId('harvest-saved')).toBeVisible();
  const cost = await c.cost();
  expect(cost.taps, `taps from the cut row: ${JSON.stringify(cost)}`).toBeLessThanOrEqual(6);
  expect(cost.taps, 'the old route (task O4) needs 6 taps with the planting chip: this one is shorter').toBeLessThan(6);
});

for (const table of ['job_spray', 'job_plantings', 'label_uses']) {
  test(`escape: ${table} becomes unreadable after the row was drawn; the stale «Κοπή» opens a form with NO planting chosen and nothing can be saved`, async ({ page }) => {
    await seasonDemo(page, table);
    const before = (await rowsOf(page, 'job_harvest')).length;
    await page.evaluate(() => sessionStorage.setItem('__breakRead', '1'));
    await openFromFirstFreeRow(page);
    await expect(pressedChips(page), 'an unknown planting is never chosen for the person').toHaveCount(0);
    await expect(page.getByTestId('harvest-chosen')).toHaveCount(0);
    await page.getByTestId('harvest-crates').fill('5');
    await page.getByTestId('harvest-cutby-option').first().click();
    await page.getByTestId('harvest-dest-store').click();
    await page.locator('main button', { hasText: /^Καταγραφή$/ }).click();
    await expect(page.getByTestId('harvest-planting-error')).toBeVisible();
    await page.evaluate(() => sessionStorage.removeItem('__breakRead'));
    expect((await rowsOf(page, 'job_harvest')).length, 'nothing was written').toBe(before);
  });
}

test('escape: the planting became held (a spray with a missing waiting period) after the row was drawn; the stale button opens a form that does not choose it', async ({ page }) => {
  await seasonDemo(page);
  // a new spray job whose waiting period is not recorded, linked to EVERY planting: each one is «unknown» now, but the screen still shows its free rows
  await clone(page, `
    const tx = db.transaction(['job_spray', 'job_plantings', 'plantings'], 'readwrite');
    const sp = tx.objectStore('job_spray').getAll(); const lk = tx.objectStore('job_plantings').getAll(); const pl = tx.objectStore('plantings').getAll();
    tx.oncomplete = () => done();
    pl.onsuccess = () => {
      const s = sp.result[0]; const l = lk.result[0]; const job = 'dv24-stale-job';
      tx.objectStore('job_spray').put({ ...s, id: 'dv24-stale-spray', job_id: job, sprayed_at: new Date().toISOString(), phi_days: '', rei_hours: '' });
      for (const p of pl.result) tx.objectStore('job_plantings').put({ ...l, id: 'dv24-stale-link-' + p.id, job_id: job, planting_id: p.id });
    };`);
  const before = (await rowsOf(page, 'job_harvest')).length;
  await openFromFirstFreeRow(page);
  await expect(page.locator('[data-testid="harvest-chip"]:has(svg)').first(), 'control: the chips now carry the lock').toBeVisible();
  await expect(pressedChips(page)).toHaveCount(0);
  await expect(page.getByTestId('harvest-chosen')).toHaveCount(0);
  expect((await rowsOf(page, 'job_harvest')).length).toBe(before);
});

test('escape: the planting became planned (not sown) after the row was drawn; the stale button opens a form that does not choose it', async ({ page }) => {
  await seasonDemo(page);
  await clone(page, `
    const tx = db.transaction('plantings', 'readwrite'); const q = tx.objectStore('plantings').getAll();
    tx.oncomplete = () => done();
    q.onsuccess = () => { for (const p of q.result) tx.objectStore('plantings').put({ ...p, status: 'planned' }); };`);
  await openFromFirstFreeRow(page);
  await expect(page.getByTestId('harvest-chip').first(), 'control: a planned chip is disabled').toBeDisabled();
  await expect(pressedChips(page)).toHaveCount(0);
  await expect(page.getByTestId('harvest-chosen')).toHaveCount(0);
});

test('escape (the planting gate alone): a SIGNED spray with a running waiting period and a finished re-entry period is written after the row was drawn; the stale button opens a form that does not choose it', async ({ page }) => {
  await seasonDemo(page);
  // the Demo's own signed spray (label PHI 7 days, REI 24 h, sprayed two days ago: re-entry over, harvest wait running) is linked to EVERY planting: no re-entry line anywhere, only the per-planting gate can say «not free»
  await clone(page, `
    const tx = db.transaction(['job_spray', 'job_plantings', 'plantings'], 'readwrite');
    const sp = tx.objectStore('job_spray').getAll(); const lk = tx.objectStore('job_plantings').getAll(); const pl = tx.objectStore('plantings').getAll();
    tx.oncomplete = () => done();
    pl.onsuccess = () => {
      const now = Date.now();
      const s = sp.result.find((x) => x.label_state === 'signed' && Date.parse(x.rei_until) < now && Date.parse(x.phi_until) > now);
      if (!s) throw new Error('no signed spray with a running PHI and a finished REI in the Demo');
      for (const p of pl.result) tx.objectStore('job_plantings').put({ ...lk.result[0], id: 'dv24-phi-link-' + p.id, job_id: s.job_id, planting_id: p.id });
    };`);
  const before = (await rowsOf(page, 'job_harvest')).length;
  await openFromFirstFreeRow(page);
  await expect(page.getByTestId('harvest-chip').filter({ hasText: 'έως' }).first(), 'control: the chips show a running wait').toBeVisible();
  await expect(page.getByTestId('harvest-rei'), 'control: no re-entry note, the field is open').toHaveCount(0);
  await expect(pressedChips(page)).toHaveCount(0);
  await expect(page.getByTestId('harvest-chosen')).toHaveCount(0);
  expect((await rowsOf(page, 'job_harvest')).length).toBe(before);
});

test('escape (the re-entry line alone): the planting is free by its own gate but a spray on another planting of its field starts a re-entry line after the row was drawn; the stale button opens a form that does not choose it', async ({ page }) => {
  await seasonDemo(page);
  // a new planting in EVERY field gets the Demo's spray of today (re-entry running): the old plantings are untouched (their own gate stays «free»), every field now has a re-entry line
  await clone(page, `
    const tx = db.transaction(['job_spray', 'job_plantings', 'plantings'], 'readwrite');
    const sp = tx.objectStore('job_spray').getAll(); const lk = tx.objectStore('job_plantings').getAll(); const pl = tx.objectStore('plantings').getAll();
    tx.oncomplete = () => done();
    pl.onsuccess = () => {
      const now = Date.now();
      const s = sp.result.find((x) => Date.parse(x.rei_until) > now && x.label_state === 'signed');
      if (!s) throw new Error('no spray with a running re-entry period in the Demo');
      const seen = new Set();
      for (const p of pl.result.filter((x) => x.status === 'growing' || x.status === 'harvesting')) {
        if (seen.has(p.parcel_id)) continue; seen.add(p.parcel_id);
        tx.objectStore('plantings').put({ ...p, id: 'dv24-rei-planting-' + p.parcel_id });
        tx.objectStore('job_plantings').put({ ...lk.result[0], id: 'dv24-rei-link-' + p.parcel_id, job_id: s.job_id, planting_id: 'dv24-rei-planting-' + p.parcel_id });
      }
    };`);
  const before = (await rowsOf(page, 'job_harvest')).length;
  await openFromFirstFreeRow(page);
  await expect(page.getByTestId('harvest-chip').filter({ hasText: 'Επανείσοδος' }).first(), 'control: the chips carry the re-entry wording').toBeVisible();
  await expect(pressedChips(page)).toHaveCount(0);
  await expect(page.getByTestId('harvest-chosen')).toHaveCount(0);
  expect((await rowsOf(page, 'job_harvest')).length).toBe(before);
});

test('the button names its planting for a screen reader: «Κοπή · crop · field», and its visible text is still «Κοπή»', async ({ page }) => {
  await seasonDemo(page);
  const row = freeRows(page).first();
  const crop = (await row.locator('.field-head strong').innerText()).trim();
  const parcel = (await row.locator('.field-head .muted').innerText()).trim().replace(/\s+/g, ' ');
  const btn = goBtn(page).first();
  await expect(btn).toHaveText('Κοπή');
  await expect(btn).toHaveAttribute('aria-label', `Κοπή · ${crop} · ${parcel}`);
});
