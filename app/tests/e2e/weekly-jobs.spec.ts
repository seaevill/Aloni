import { expect, test } from '@playwright/test';
import { iphone } from './helpers/iphone';
import { openSettings } from './helpers/tabs';

// hata-19: «Ολοκληρωμένες εργασίες» in the weekly report named a job by its parcel (a spray job has none: «— άγνωστο») and repeated the sprays already listed above it.
test('season Demo: the weekly report lists no done job twice and none as «άγνωστο»', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  const errors = await iphone(page);
  await openSettings(page);
  await page.getByTestId('demo-season-load').click();
  await expect(page.locator('nav.tabs [data-tab="today"]')).toHaveAttribute('aria-current', 'page');      // ev-48: a finished load opens Σήμερα of the Demo farm
  await expect(page.getByTestId('demo-banner')).toBeVisible();
  await page.locator('nav.tabs [data-tab="more"]').click();
  await page.getByTestId('open-weekly-report').click();
  const report = page.getByTestId('weekly-report');
  await expect(report.getByRole('heading', { name: 'Ολοκληρωμένες εργασίες' })).toBeVisible();
  await page.waitForTimeout(600);
  const section = (heading: string) => report.evaluate((root, h) => {
    const head = [...root.querySelectorAll('h2')].find((e) => e.textContent === h);
    const card = head?.nextElementSibling;
    return [...(card?.querySelectorAll('li') ?? [])].map((li) => li.textContent ?? '');
  }, heading);
  const sprays = await section('Ψεκασμοί');
  const jobs = await section('Ολοκληρωμένες εργασίες');
  expect(sprays.length, 'the season Demo has sprays this week').toBeGreaterThan(0);
  expect(jobs.filter((l) => l.includes('άγνωστο')), 'no job line is «άγνωστο»').toEqual([]);
  const sprayTimes = new Set(sprays.map((s) => s.split(' · ').pop()));
  expect(jobs.filter((l) => sprayTimes.has(l.split(' · ').pop())), 'a spray is listed once, under Ψεκασμοί').toEqual([]);
  expect(errors).toEqual([]);
});

// A done job that is not a spray is named by its kind + crop + parcel (the parcel is found through its planting link), and is never «άγνωστο».
test('season Demo: a done fertilising job reads kind · crop · parcel', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await iphone(page);
  await openSettings(page);
  await page.getByTestId('demo-season-load').click();
  await expect(page.locator('nav.tabs [data-tab="today"]')).toHaveAttribute('aria-current', 'page');      // ev-48: a finished load opens Σήμερα of the Demo farm
  await expect(page.getByTestId('demo-banner')).toBeVisible();
  const names = await page.evaluate(() => new Promise<{ crop: string; parcel: string }>((ok, bad) => {
    const o = indexedDB.open('aloni'); o.onerror = () => bad(new Error('open'));
    o.onsuccess = () => {
      const db = o.result; const tx = db.transaction(['plantings', 'crops', 'parcels', 'jobs', 'job_plantings'], 'readwrite');
      const pl = tx.objectStore('plantings').getAll(); const cr = tx.objectStore('crops').getAll(); const pa = tx.objectStore('parcels').getAll();
      let out = { crop: '', parcel: '' };
      tx.oncomplete = () => ok(out);
      const go = () => {
        if (pl.readyState !== 'done' || cr.readyState !== 'done' || pa.readyState !== 'done') return;
        const p = (pl.result as Array<Record<string, string>>).find((r) => !r.deleted_at && (cr.result as Array<Record<string, string>>).some((c) => c.id === r.crop_id))!;
        const crop = (cr.result as Array<Record<string, string>>).find((c) => c.id === p.crop_id)!; const parcel = (pa.result as Array<Record<string, string>>).find((c) => c.id === p.parcel_id)!;
        out = { crop: crop.name_el ?? crop.name, parcel: parcel.name_el ?? parcel.name };
        const now = new Date(Date.now() - 86_400_000).toISOString();
        tx.objectStore('jobs').put({ id: '00000000-0000-4000-8000-0000000000f1', farm_id: p.farm_id, kind: 'fertilise', status: 'done', done_at: now, created_at: now, updated_at: now, deleted_at: null });
        tx.objectStore('job_plantings').put({ id: '00000000-0000-4000-8000-0000000000f2', farm_id: p.farm_id, job_id: '00000000-0000-4000-8000-0000000000f1', planting_id: p.id, created_at: now, updated_at: now, deleted_at: null });
      };
      pl.onsuccess = go; cr.onsuccess = go; pa.onsuccess = go;
    };
  }));
  await page.reload();
  await page.locator('nav.tabs [data-tab="more"]').click();
  await page.getByTestId('open-weekly-report').click();
  const line = page.getByTestId('weekly-report').locator('li', { hasText: 'Λίπανση' });
  await expect(line).toHaveCount(1);
  await expect(line).toContainText(names.crop);
  await expect(line).toContainText(names.parcel);
  await expect(line).not.toContainText('άγνωστο');
});
