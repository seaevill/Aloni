import { expect, test } from '@playwright/test';
import { iphone } from './helpers/iphone';
import { setup } from './helpers/farm';

// tp-4: the register's missing values grouped by cause: «registration number: 3 records» → one row per product; typing one number closes every record of that product. The per-record list stays below.
test.use({ viewport: { width: 375, height: 812 } });

test('grouped by cause: two products without a number cover three records; typing both numbers removes every linked record from the list', async ({ page }) => {
  await iphone(page);
  await setup(page, true);
  await page.locator('nav.tabs [data-tab="today"]').click();
  await expect(page.getByTestId('today-counts')).toBeVisible();
  await page.evaluate(() => new Promise<void>((ok, bad) => {
    const o = indexedDB.open('aloni'); o.onerror = () => bad(new Error('open'));
    o.onsuccess = () => {
      const tx = o.result.transaction(['plantings', 'products', 'job_spray', 'job_plantings'], 'readwrite');
      const pl = tx.objectStore('plantings').getAll();
      tx.oncomplete = () => ok();
      pl.onsuccess = () => {
        const p = (pl.result as Array<{ id: string; farm_id: string }>)[0]!;
        const sprays: Array<[string, string]> = [['1', 'tp4-pa'], ['2', 'tp4-pa'], ['3', 'tp4-pb']];
        tx.objectStore('products').put({ id: 'tp4-pa', farm_id: p.farm_id, name: 'Alpha', type: 'fungicide', unit: 'kg' });
        tx.objectStore('products').put({ id: 'tp4-pb', farm_id: p.farm_id, name: 'Beta', type: 'fungicide', unit: 'kg' });
        for (const [n, prod] of sprays) {
          tx.objectStore('job_plantings').put({ id: `tp4-l${n}`, farm_id: p.farm_id, job_id: `tp4-j${n}`, planting_id: p.id, area_str_treated: '0.25' });
          tx.objectStore('job_spray').put({ id: `tp4-s${n}`, farm_id: p.farm_id, job_id: `tp4-j${n}`, product_id: prod, sprayed_at: `2026-11-1${n}T08:00:00Z`, started_at: `2026-11-1${n}T07:00:00Z`, bbch: '14', dose_str: '0.025', dose_unit: 'ml/str' });
        }
      };
    };
  }));
  await page.reload();
  await page.locator('nav.tabs [data-tab="more"]').click();
  await page.getByTestId('open-register').click();
  const shot = process.env.TP4_SHOT;   // evidence for the PR
  if (shot) { await page.waitForTimeout(800); await page.screenshot({ path: `${shot}-closed.png`, animations: 'disabled' }); }
  const head = page.getByTestId('register-cause-auth');
  await expect(head).toContainText('αριθμός έγκρισης προϊόντος');
  await expect(head).toContainText('3 εγγραφές χρειάζονται συμπλήρωση');
  await expect(page.getByTestId('register-cause-item')).toHaveCount(0);   // closed until tapped
  await head.click();
  const items = page.getByTestId('register-cause-item');
  await expect(items).toHaveCount(2);
  await expect(items.filter({ hasText: 'Alpha' })).toContainText('2 εγγραφές');
  await expect(items.filter({ hasText: 'Beta' })).toContainText('1 εγγραφή');
  if (shot) { await page.getByTestId('register-cause').scrollIntoViewIfNeeded(); await page.screenshot({ path: `${shot}-open.png`, animations: 'disabled' }); }
  await expect(page.locator('[data-testid="register-fillin-item"][data-code="missing_authorisation_number"]')).toHaveCount(3);   // the per-record list is still all there
  for (const [name, no] of [['Alpha', '101/45'], ['Beta', '202/45']] as const) {
    await page.getByTestId('register-cause-item').filter({ hasText: name }).getByTestId('register-cause-go').click();
    await page.getByTestId('register-cause-reg').fill(no);
    await page.getByTestId('register-cause-reg-save').click();
  }
  await expect(page.getByTestId('register-cause-auth')).toHaveCount(0);
  await expect(page.locator('[data-testid="register-fillin-item"][data-code="missing_authorisation_number"]')).toHaveCount(0);   // every linked record left the list
});
