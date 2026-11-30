import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import { iphone } from './helpers/iphone';
import { setup } from './helpers/farm';

test.use({ viewport: { width: 375, height: 812 } });

// tp-6: the register downloads follow an application year (default all). A spraying at 23:30 Athens on 31 Dec 2026 and its 2027 correction are in the 2026 file; 00:30 on 1 Jan 2027 is in 2027.
test('the register year filter: all by default, 2026 and 2027 split at the Athens midnight, a correction stays with its original', async ({ page }) => {
  await iphone(page);
  await setup(page, false);
  await page.evaluate(() => new Promise<void>((ok, bad) => {
    const o = indexedDB.open('aloni'); o.onerror = () => bad(new Error('open'));
    o.onsuccess = () => {
      const tx = o.result.transaction(['plantings', 'job_spray'], 'readwrite');
      const pl = tx.objectStore('plantings').getAll();
      tx.oncomplete = () => ok();
      pl.onsuccess = () => {
        const farm = (pl.result as Array<{ farm_id: string }>)[0]!.farm_id;
        const mk = (id: string, sprayedAt: string, extra: Record<string, unknown> = {}) => ({ id, farm_id: farm, job_id: 'job-' + id, product_id: 'p-x', sprayed_at: sprayedAt, created_at: sprayedAt, dose_str: '0.025', dose_unit: 'ml/str', ...extra });
        const store = tx.objectStore('job_spray');
        store.put(mk('rec-2026-orig', '2026-12-31T21:30:00Z'));
        store.put(mk('rec-2026-fix', '2026-12-31T21:30:00Z', { amends_id: 'rec-2026-orig', amend_reason: 'x', created_at: '2027-01-10T09:00:00Z' }));
        store.put(mk('rec-2027', '2026-12-31T22:30:00Z'));
      };
    };
  }));
  await page.reload();
  await page.locator('nav.tabs [data-tab="more"]').click();
  await page.getByTestId('open-register').click();
  await expect(page.getByTestId('register-years')).toBeVisible();
  await expect(page.getByTestId('register-year-all')).toHaveAttribute('aria-pressed', 'true');
  const ids = async (testid: string): Promise<string[]> => {
    const dl = page.waitForEvent('download');
    await page.getByTestId(testid).click();
    const file = test.info().outputPath('x' + Math.random().toString(36).slice(2) + '.csv');
    await (await dl).saveAs(file);
    return readFileSync(file, 'utf8').split('\r\n').slice(1).filter((l) => l !== '').map((l) => l.split(',')[0]!);
  };
  const warnIds = async () => [...new Set(await ids('register-csv-warnings'))].sort();
  expect(await warnIds()).toEqual(['rec-2026-fix', 'rec-2027']);                    // all: the head of each record, as before
  await page.getByTestId('register-year-2026').click();
  expect(await warnIds()).toEqual(['rec-2026-fix']);
  await page.getByTestId('register-year-2027').click();
  expect(await warnIds()).toEqual(['rec-2027']);
  await page.getByTestId('register-year-all').click();
  expect(await warnIds()).toEqual(['rec-2026-fix', 'rec-2027']);
});
