import { expect, test, type Page } from '@playwright/test';
import { fixClock } from './helpers/clock';
import { iphone } from './helpers/iphone';
import { setup } from './helpers/farm';
import { goTab, openSettings } from './helpers/tabs';
import { loadDemoAndSettle } from './helpers/demo';
import { openCutList } from './helpers/cut-list';
import { rowsOf } from './helpers/refuse-write';

// al-01a (safety meaning): the product page's «Για κοπή: n από m φυτεύσεις» counts n with the SAME rule as Σήμερα's cut list:
// a planned or finished planting is never «for cutting», a held, unknown or re-entry planting is not counted, an unreadable table gives no number.
test.use({ viewport: { width: 375, height: 812 }, serviceWorkers: 'block' });

/** Two more plantings of the farm's only crop, on the same field, never sprayed: one «planned», one «finished» (written straight into the phone's database, then the app is reopened). */
const addPlannedAndFinished = async (page: Page): Promise<void> => {
  const [base] = await rowsOf<Record<string, unknown>>(page, 'plantings');
  await page.evaluate((row) => new Promise<void>((ok, no) => {
    const r = indexedDB.open('aloni');
    r.onsuccess = () => {
      const tx = r.result.transaction('plantings', 'readwrite');
      for (const status of ['planned', 'finished']) tx.objectStore('plantings').put({ ...row, id: crypto.randomUUID(), status });
      tx.oncomplete = () => { r.result.close(); ok(); }; tx.onerror = () => no(tx.error);
    };
  }), base!);
  await page.reload();
};

test('a planned and a finished planting are not «for cutting»: Σήμερα and the product page give the same n', async ({ page }) => {
  await fixClock(page); await iphone(page); await setup(page, false);
  await addPlannedAndFinished(page);
  await goTab(page, 'today');
  await expect(page.getByTestId('num-cut').locator('strong')).toHaveText('1');
  await goTab(page, 'crops');
  await page.getByTestId('crop-open').first().click();
  await expect(page.getByTestId('detail-planting')).toHaveCount(3);
  await expect(page.getByTestId('crop-status')).toContainText('Για κοπή: 1 από 3 φυτεύσεις');
});

async function season(page: Page): Promise<void> {
  await fixClock(page); await iphone(page); await openSettings(page);
  await loadDemoAndSettle(page, 'demo-season-load');
  await goTab(page, 'today');
  await expect(page.getByTestId('rei-line').first()).toBeVisible();
}

test('season Demo, every crop: n is the number of its rows under «Χωρίς αναμονή»; a re-entry planting is never counted or drawn free', async ({ page }) => {
  await season(page);
  const reiParcels = await page.getByTestId('rei-line').evaluateAll((els) => els.map((e) => (e.textContent ?? '').split(' · ')[0]!.trim()));
  const list = await openCutList(page);
  await expect(list.locator('h3', { hasText: 'Επανείσοδος στα χωράφια' })).toBeVisible();
  const free = await list.locator('[data-testid="sheet-group"]').evaluateAll((els) => els.filter((el) => el.querySelector('h3')?.textContent === 'Χωρίς αναμονή')
    .flatMap((el) => [...el.querySelectorAll('[data-testid="cut"]')].map((r) => r.textContent ?? '')));
  expect(free.length).toBeGreaterThan(0);
  await page.getByTestId('sheet-close').click();
  await goTab(page, 'crops');
  const cards = page.getByTestId('crop-open');
  await expect(cards.first()).toBeVisible();
  const total = await cards.count();
  let counted = 0; let reiRows = 0;
  for (let i = 0; i < total; i += 1) {
    await cards.nth(i).click();
    const detail = page.getByTestId('crop-detail');
    const name = (await detail.locator('h1').innerText()).trim();
    const rows = detail.getByTestId('detail-planting');
    if (await rows.count() > 0) {
      const mine = free.filter((r) => r.includes(name)).length;
      counted += mine;
      await expect(detail.getByTestId('crop-status'), name).toContainText(`Για κοπή: ${mine} από `);
      for (const parcel of reiParcels) {
        for (const row of await rows.filter({ hasText: parcel }).all()) { reiRows += 1; await expect(row.getByTestId('planting-wait'), `${name} · ${parcel}`).not.toContainText('χωρίς αναμονή', { ignoreCase: true }); }
      }
    }
    await page.getByTestId('detail-back').click();
  }
  expect(counted, 'the cards covered every free row (never vacuous)').toBe(free.length);
  expect(reiRows, 'the season Demo has plantings on a re-entry field').toBeGreaterThan(0);
});

test('parcels unreadable: the product page gives no count («άγνωστο»), never 0 or a number', async ({ page }) => {
  await page.addInitScript(`(() => { for (const [proto, names] of [[IDBIndex.prototype, ['getAll', 'openCursor']], [IDBObjectStore.prototype, ['getAll', 'openCursor']]]) for (const m of names) { const orig = proto[m]; proto[m] = function (...a) { if (sessionStorage.getItem('__breakRead') === '1' && (this.objectStore ? this.objectStore.name : this.name) === 'parcels') throw new DOMException('read refused by the test', 'UnknownError'); return orig.apply(this, a); }; } })();`);
  await fixClock(page); await iphone(page); await setup(page, false);
  await page.evaluate(() => sessionStorage.setItem('__breakRead', '1'));
  await goTab(page, 'crops');
  await page.getByTestId('crop-open').first().click();
  await expect(page.getByTestId('crop-status')).toContainText('Για κοπή: — άγνωστο από');
});
