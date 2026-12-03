import { expect, test } from '@playwright/test';
import { iphone } from './helpers/iphone';
import { setup } from './helpers/farm';
import { openSettings } from './helpers/tabs';
import { loadDemoAndSettle } from './helpers/demo';

// dv-16: the stat tile. Label on top, the big value, seven bars (never a line); a missing value says «άγνωστο», never 0 or a dash; the weather sheet shows its four values as tiles.
test.use({ viewport: { width: 375, height: 812 } });

test('gallery: seven slots, a gap is no bar, no line chart is left', async ({ page }) => {
  await page.goto('/?ds-gallery');
  const tiles = page.locator('[data-testid="gallery-viz"] .ds-stat');
  await expect(tiles).toHaveCount(2);
  await expect(tiles.nth(0).locator('.ds-stat-slot')).toHaveCount(7);
  await expect(tiles.nth(0).locator('rect.ds-stat-bar')).toHaveCount(6);                 // [3,null,5,2,4,0,6]: one gap, the logged 0 keeps a stub
  await expect(tiles.nth(0).locator('.ds-stat-slot[data-known="no"]')).toHaveCount(1);
  await expect(tiles.nth(1).locator('.ds-bignum-value')).toHaveText('άγνωστο');            // missing: never 0, never a dash
  await expect(tiles.nth(1).locator('rect.ds-stat-bar')).toHaveCount(0);
  await expect(tiles.nth(1).locator('figcaption')).not.toBeEmpty();                        // the bars never stand alone
  await expect(page.locator('polyline, .ds-spark')).toHaveCount(0);
});

test('Παραγγελίες (season Demo): the 7-day tile is a stat tile with seven bars, its caption and no line', async ({ page }) => {
  await iphone(page);
  await openSettings(page);
  await loadDemoAndSettle(page, 'demo-season-load');
  await expect(page.getByTestId('demo-banner')).toBeVisible();
  await page.locator('nav.tabs [data-tab="orders"]').click();
  const tile = page.getByTestId('today-cut7-big');
  await expect(tile.locator('.ds-bignum-value')).toHaveText(/\d/);
  await expect(tile.locator('.ds-stat-slot')).toHaveCount(7);
  expect(await tile.locator('rect.ds-stat-bar').count()).toBeGreaterThan(0);
  await expect(tile.locator('polyline')).toHaveCount(0);
  await expect(tile.locator('figcaption')).not.toBeEmpty();
});

test('Παραγγελίες, no harvest logged: «άγνωστο», no bars, not 0 and not a dash', async ({ page }) => {
  await iphone(page);
  await setup(page, true);
  await page.locator('nav.tabs [data-tab="orders"]').click();
  const tile = page.getByTestId('today-cut7-big');
  await expect(tile.locator('.ds-bignum-value')).toHaveText('άγνωστο');
  await expect(tile.locator('rect.ds-stat-bar')).toHaveCount(0);
});

test('weather sheet: wind, gusts, rain and humidity are four tiles; a missing humidity says «άγνωστο»', async ({ page }) => {
  await iphone(page);
  await setup(page, true);
  await page.evaluate(() => new Promise<void>((done) => {
    const r = indexedDB.open('aloni');
    r.onsuccess = () => {
      const tx = r.result.transaction(['parcels', 'weather'], 'readwrite');
      tx.objectStore('parcels').getAll().onsuccess = (e) => {
        const p = (e.target as IDBRequest<Array<{ id: string; farm_id: string }>>).result[0]!;
        const days = [0, 1].map((i) => ({ date: new Date(Date.now() + i * 86_400_000).toLocaleDateString('sv-SE', { timeZone: 'Europe/Athens' }), tmin: 3, tmax: 11, rain_mm: 0.4, wind_kmh: 12, gust_kmh: 30, model: 'metno', issued_at: new Date().toISOString() }));
        tx.objectStore('weather').put({ id: p.id, farm_id: p.farm_id, parcel_id: p.id, days });
      };
      tx.oncomplete = () => done();
    };
  }));
  await page.reload();
  await page.locator('nav.tabs [data-tab="today"]').click();
  await page.getByTestId('weather-open').click();
  const sheet = page.getByTestId('sheet-weather');
  await expect(sheet.locator('.ds-stat')).toHaveCount(4);
  await expect(sheet.getByTestId('weather-humidity')).toContainText('Υγρασία');
  await expect(sheet.getByTestId('weather-humidity').locator('.ds-bignum-value')).toHaveText('άγνωστο');
  await expect(sheet.getByTestId('weather-gust').locator('.ds-bignum-value')).toContainText('30');
});
