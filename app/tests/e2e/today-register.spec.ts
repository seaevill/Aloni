import { expect, test } from '@playwright/test';
import { iphone } from './helpers/iphone';
import { setup } from './helpers/farm';

// Σήμερα: one line «Αρχείο ψεκασμών: N εγγραφές χρειάζονται συμπλήρωση» (ar-2b). It shows only while records lack a value, it is a single line (no card), and a tap opens the register.
test.use({ viewport: { width: 375, height: 812 } });

test('Demo: the line shows the same number as the register, takes one line, and opens the register', async ({ page }) => {
  await page.goto('/');
  await page.getByTestId('empty-state').locator('button').nth(1).click();
  await expect(page.getByTestId('today-counts')).toBeVisible();
  const line = page.getByTestId('today-register');
  await expect(line).toBeVisible();
  await expect(line).toContainText('Αρχείο ψεκασμών:');
  await expect(line).toContainText(/\d+ εγγραφ(ή χρειάζεται|ές χρειάζονται) συμπλήρωση/);
  const shown = (await line.innerText()).match(/(\d+) εγγραφ/)?.[1];
  expect((await line.boundingBox())?.height).toBeLessThanOrEqual(72);                    // one row, not a card
  expect((await line.boundingBox())?.height).toBeGreaterThanOrEqual(44);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);
  const evidence = process.env.AR2B_SHOT;
  if (evidence) await page.screenshot({ path: evidence, animations: 'disabled' });
  await line.click();
  await expect(page.getByTestId('register')).toBeVisible();
  await expect(page.getByTestId('register-fillin-count')).toContainText(`${shown} εγγραφ`);
});

test('a real farm with no spraying has no line; one incomplete record shows «1 εγγραφή» and the line opens the register', async ({ page }) => {
  await iphone(page);
  await setup(page, true);
  await page.locator('nav.tabs [data-tab="today"]').click();
  await expect(page.getByTestId('today-counts')).toBeVisible();
  await expect(page.getByTestId('today-register')).toHaveCount(0);                      // nothing to complete: the line is not there
  await page.evaluate(() => new Promise<void>((ok, bad) => {
    const o = indexedDB.open('aloni'); o.onerror = () => bad(new Error('open'));
    o.onsuccess = () => {
      const tx = o.result.transaction(['plantings', 'products', 'job_spray', 'job_plantings'], 'readwrite');
      const pl = tx.objectStore('plantings').getAll(); const pr = tx.objectStore('products').getAll();
      tx.oncomplete = () => ok();
      pl.onsuccess = () => pr.onsuccess = () => {
        const p = (pl.result as Array<{ id: string; farm_id: string }>)[0]!; const prod = (pr.result as Array<{ id: string }>)[0]!;
        tx.objectStore('job_plantings').put({ id: 'ar2b-l', farm_id: p.farm_id, job_id: 'ar2b-j', planting_id: p.id, area_str_treated: '0.25' });
        tx.objectStore('job_spray').put({ id: 'ar2b-s', farm_id: p.farm_id, job_id: 'ar2b-j', product_id: prod.id, sprayed_at: '2026-11-20T08:00:00Z', dose_str: '0.025', dose_unit: 'ml/str' });
      };
    };
  }));
  await page.reload();
  await page.locator('nav.tabs [data-tab="today"]').click();
  const line = page.getByTestId('today-register');
  await expect(line).toHaveText('Αρχείο ψεκασμών: 1 εγγραφή χρειάζεται συμπλήρωση');
  await line.click();
  await expect(page.getByTestId('register-fillin-count')).toHaveText('1 εγγραφή χρειάζεται συμπλήρωση');
});

// tp-3: a gap only the agronomist or a source can close (the crop's EPPO code, left empty on purpose for celery) is not in Σήμερα's count; the register lists it apart, and the record is still there.
test('a record lacking only the EPPO code: no Σήμερα line, but the register lists it under its own heading', async ({ page }) => {
  await iphone(page);
  await setup(page, true);
  await page.locator('nav.tabs [data-tab="today"]').click();
  await expect(page.getByTestId('today-counts')).toBeVisible();
  await page.evaluate(() => new Promise<void>((ok, bad) => {
    const o = indexedDB.open('aloni'); o.onerror = () => bad(new Error('open'));
    o.onsuccess = () => {
      const tx = o.result.transaction(['plantings', 'products', 'crops', 'parcels', 'job_spray', 'job_plantings'], 'readwrite');
      const pl = tx.objectStore('plantings').getAll(); const pr = tx.objectStore('products').getAll(); const cr = tx.objectStore('crops').getAll(); const pa = tx.objectStore('parcels').getAll();
      tx.oncomplete = () => ok();
      pl.onsuccess = () => pr.onsuccess = () => cr.onsuccess = () => pa.onsuccess = () => {
        const p = (pl.result as Array<{ id: string; farm_id: string; crop_id: string; parcel_id: string }>)[0]!; const prod = (pr.result as Array<{ id: string }>)[0]!;
        const crop = (cr.result as Array<{ id: string }>).find((c) => c.id === p.crop_id)!; const parcel = (pa.result as Array<{ id: string }>).find((x) => x.id === p.parcel_id)!;
        tx.objectStore('crops').put({ ...crop, slug: 'celery' });
        tx.objectStore('products').put({ ...prod, reg_no: '123/45' });
        tx.objectStore('parcels').put({ ...parcel, opekepe_code: '001' });
        tx.objectStore('job_plantings').put({ id: 'tp3-l', farm_id: p.farm_id, job_id: 'tp3-j', planting_id: p.id, area_str_treated: '0.25' });
        tx.objectStore('job_spray').put({ id: 'tp3-s', farm_id: p.farm_id, job_id: 'tp3-j', product_id: prod.id, sprayed_at: '2026-11-20T08:00:00Z', started_at: '2026-11-20T07:00:00Z', bbch: '14', dose_str: '0.025', dose_unit: 'ml/str' });
      };
    };
  }));
  await page.reload();
  await page.locator('nav.tabs [data-tab="today"]').click();
  await expect(page.getByTestId('today-counts')).toBeVisible();
  const shot = process.env.TP3_SHOT;   // evidence for the PR: the same data before and after the change
  if (shot) await page.screenshot({ path: `${shot}-today.png`, animations: 'disabled' });
  const todayLine = await page.getByTestId('today-register').count();
  await page.locator('nav.tabs [data-tab="more"]').click();
  await page.getByTestId('open-register').click();
  if (shot) { await page.getByTestId('register').scrollIntoViewIfNeeded(); await page.waitForTimeout(500); await page.screenshot({ path: `${shot}-register.png`, animations: 'disabled' }); }
  expect(todayLine).toBe(0);
  await expect(page.getByTestId('register-fillin')).toHaveCount(0);
  await expect(page.getByTestId('register-needsource-count')).toContainText('1 εγγραφή χρειάζεται συμπλήρωση');
  await expect(page.getByTestId('register-needsource-item')).toHaveAttribute('data-code', 'missing_eppo_code');
  await expect(page.getByTestId('register-fill-go')).toHaveCount(0);
});
