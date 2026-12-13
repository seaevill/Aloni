import { expect, test, type Page } from '@playwright/test';
import { iphone } from './helpers/iphone';
import { setup } from './helpers/farm';
import { openSettings } from './helpers/tabs';
import { fixClock } from './helpers/clock';
import { loadDemoAndSettle } from './helpers/demo';

// dv-7: the conditions card is the first thing on Σήμερα; Υγρασία (humidity) existed only on the four weather tiles, so the weather sheet gets it first (nothing is lost).
test.use({ viewport: { width: 375, height: 812 } });

const seed = (page: Page) => page.evaluate(() => new Promise<void>((done) => {
  const r = indexedDB.open('aloni');
  r.onsuccess = () => {
    const tx = r.result.transaction(['parcels', 'weather'], 'readwrite');
    tx.objectStore('parcels').getAll().onsuccess = (e) => {
      const p = (e.target as IDBRequest<Array<{ id: string; farm_id: string }>>).result[0]!;
      const days = [0, 1, 2, 3].map((i) => ({ date: new Date(Date.now() + i * 86_400_000).toLocaleDateString('sv-SE', { timeZone: 'Europe/Athens' }), tmin: 3, tmax: 11, rain_mm: 0.4, wind_kmh: 12, gust_kmh: 30, rh_pct: 61, model: 'metno', issued_at: new Date(Date.now() - 3 * 3_600_000).toISOString() }));
      tx.objectStore('weather').put({ id: p.id, farm_id: p.farm_id, parcel_id: p.id, days });
    };
    tx.oncomplete = () => done();
  };
}));

test('the weather sheet shows Υγρασία (the humidity that used to live only on Σήμερα)', async ({ page }) => {
  await iphone(page);
  await setup(page, true);
  await seed(page);
  await page.reload();
  await page.locator('nav.tabs [data-tab="today"]').click();
  await expect(page.getByTestId('wx-source')).toContainText('MET Norway');                 // the source and its age stay on the card
  await expect(page.getByTestId('wx-now-line')).toContainText('11');
  await page.getByTestId('weather-open').click();
  const sheet = page.getByTestId('sheet-weather');
  await expect(sheet).toBeVisible();
  await expect(sheet.getByTestId('weather-humidity')).toContainText('Υγρασία');
  await expect(sheet.getByTestId('weather-humidity')).toContainText('61%');
});

// rk-1 (2026-12-13): the dv-7 / dv-38a conditions CARD (weather tiles + five days + every safety line + the register line) is now a block of three: the weather in ONE line, ONE card with the re-entry and unknown-wait lines, the orders line.
// The register line («Αρχείο ψεκασμών …») is its own calm line under the cut block, no longer inside the card. What stays: it comes first, small, and every safety line is in it.
test('Σήμερα (season Demo): the conditions block comes first, small: the weather line, ONE card with every safety line, the orders line; the register line is its own line below the cut block', async ({ page }) => {
  await fixClock(page);
  await iphone(page);
  await openSettings(page);
  await loadDemoAndSettle(page, 'demo-season-load');
  await expect(page.getByTestId('demo-banner')).toBeVisible();
  await page.locator('nav.tabs [data-tab="today"]').click();
  const card = page.getByTestId('conditions');
  await expect(card).toBeVisible();
  const top = (id: string) => page.evaluate((i) => document.querySelector('[data-testid="' + i + '"]')!.getBoundingClientRect().top + window.scrollY, id);
  expect(await top('weather-strip'), 'the weather line starts in the first 200 px').toBeLessThanOrEqual(200);
  const box = (await card.boundingBox())!;
  expect(box.y + box.height, 'the block ends within 520 px').toBeLessThanOrEqual(520);
  await expect(card.getByTestId('wx-tile'), 'the four tiles are gone: the weather is one line, the sheet keeps every value').toHaveCount(0);
  await expect(page.getByTestId('wx-day')).toHaveCount(0);
  await expect(card.getByTestId('wx-now-temp')).toHaveCount(1);                               // the temperature lives in the line (dt-3 reads it there)
  for (const id of ['weather-strip', 'rei-today', 'urgent', 'loads-line']) await expect(card.getByTestId(id), id + ' sits inside the block').toBeVisible();
  await expect(card.getByTestId('today-register'), 'the register line is not in the card any more').toHaveCount(0);
  await expect(page.getByTestId('today-register')).toBeVisible();
  await expect(card.getByTestId('weather-open')).toBeVisible();
  const order = await page.evaluate(() => ['conditions', 'spray-open', 'cut-today', 'today-register'].map((id) => document.querySelector('[data-testid="' + id + '"]')!.getBoundingClientRect().top));
  expect([...order].sort((a, b) => a - b)).toEqual(order);
  await expect(card.getByTestId('urgent-action')).toBeVisible();
  await page.getByTestId('weather-open').click();
  await expect(page.getByTestId('sheet-weather')).toBeVisible();
});
