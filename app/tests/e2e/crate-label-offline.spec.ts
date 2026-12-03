import { expect, test } from '@playwright/test';
import { iphone } from './helpers/iphone';
import { setup } from './helpers/farm';
import { openWho } from './helpers/who';

// hata-95: since #977 the crate-label sheet is a lazy chunk (warmed by warmLazyScreens() after the first screen). lazy-screens-offline.spec.ts covers only the Άλλα screens.
// The first session is the hard case: no service worker controls the page yet. Simulated with none at all: online once, warm-up done, then no signal, and the label of a harvest must still open.
// A GUARD, not a red test: the behaviour already works (every lazy screen is imported while online); this keeps it so.
test.use({ serviceWorkers: 'block' });

const HARVEST = '3f2a9c1e-7b44-4d0a-8c11-aa00bb22cc33';

test('first session, then no signal: the crate label of a harvest still opens', async ({ page, context }) => {
  const errors = await iphone(page);
  await setup(page, true);
  await page.evaluate((id) => new Promise<void>((ok, bad) => {
    const o = indexedDB.open('aloni'); o.onerror = () => bad(new Error('open'));
    o.onsuccess = () => {
      const tx = o.result.transaction(['plantings', 'job_harvest'], 'readwrite');
      const pl = tx.objectStore('plantings').getAll();
      tx.oncomplete = () => ok();
      pl.onsuccess = () => {
        const p = (pl.result as Array<{ id: string; farm_id: string }>)[0]!;
        tx.objectStore('job_harvest').put({ id, farm_id: p.farm_id, planting_id: p.id, harvested_at: new Date().toISOString(), crates_str: '12', created_at: new Date().toISOString() });
      };
    };
  }), HARVEST);
  // q-2c: setup() ends ON Σήμερα, which has already read its tables; this write goes behind the app's back (no dataVersion++), so a tab click on the tab already open re-reads nothing. Leave and come back, as the owner does: Σήμερα is drawn again and reads the harvest.
  await page.locator('nav.tabs [data-tab="parcels"]').click();
  await page.locator('nav.tabs [data-tab="today"]').click();
  await page.waitForLoadState('networkidle');       // the warm-up imports (every lazy chunk, the crate label included) have finished while online
  await context.setOffline(true);
  // no reload (it could not fetch the page): open the record from Σήμερα, then its label, as the owner does
  await openWho(page);
  await page.getByTestId('today-done-row').first().click();
  await expect(page.getByTestId('done-sheet')).toBeVisible();
  await page.getByTestId('crate-open').click();
  await expect(page.getByTestId('crate-label')).toBeVisible();
  await expect(page.getByTestId('crate-lot')).toHaveText('Παρτίδα 3F2A9C1E');
  await expect(page.getByTestId('lazy-screen-failed')).toHaveCount(0);
  await expect(page.getByTestId('lazy-screen-loading')).toHaveCount(0);
  await context.setOffline(false);
  expect(errors).toEqual([]);
});
