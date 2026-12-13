import { expect, test } from '@playwright/test';
import { iphone } from './helpers/iphone';
import { setup } from './helpers/farm';

// rk-1 (bekçi note c): a stored forecast that has other days but NO entry for today must not make the weather line say «put a location on the field» (a parcel HAS a location and weather).
// The line shows the dash for each value (never 0, nothing invented); the no-location prompt is only for a farm with no stored weather at all.
test.use({ viewport: { width: 375, height: 812 } });

test('stored weather without an entry for today: the line shows dashes, never the no-location prompt (escape: no weather at all still shows it)', async ({ page }) => {
  await iphone(page);
  await setup(page, true);
  await page.locator('nav.tabs [data-tab="today"]').click();
  await expect(page.getByTestId('wx-none'), 'no stored weather: the prompt is right').toBeVisible();
  await page.evaluate(() => new Promise<void>((done) => {
    const r = indexedDB.open('aloni');
    r.onsuccess = () => {
      const tx = r.result.transaction(['parcels', 'weather'], 'readwrite');
      tx.objectStore('parcels').getAll().onsuccess = (e) => {
        const p = (e.target as IDBRequest<Array<{ id: string; farm_id: string }>>).result[0]!;
        const days = [1, 2, 3].map((i) => ({ date: new Date(Date.now() + i * 86_400_000).toLocaleDateString('sv-SE', { timeZone: 'Europe/Athens' }), tmin: 3, tmax: 11, model: 'metno', issued_at: new Date(Date.now() - 3_600_000).toISOString() }));
        tx.objectStore('weather').put({ id: p.id, farm_id: p.farm_id, parcel_id: p.id, days });
      };
      tx.oncomplete = () => done();
    };
  }));
  await page.reload();
  await page.locator('nav.tabs [data-tab="today"]').click();
  await expect(page.getByTestId('wx-now-line')).toBeVisible();
  await expect(page.getByTestId('wx-none'), 'the other days exist: never «put a location»').toHaveCount(0);
  const parts = await page.getByTestId('wx-now-line').locator('span').allInnerTexts();
  expect(parts.map((p) => p.trim())).toEqual(['—', '—', '—']);
});
