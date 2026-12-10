import { expect, test } from '@playwright/test';
import { iphone } from './helpers/iphone';
import { openWorkerView } from './helpers/tabs';

test.use({ viewport: { width: 375, height: 812 } });

test('the worker says where the crates went: two big tiles, a direct dispatch asks for NO receiver name or phone (hata-68: owner only); the choice stays on the phone and never on the synced row', async ({ page }) => {
  await iphone(page);
  await page.getByTestId('empty-state').locator('button').nth(1).click();
  await expect(page.getByTestId('demo-banner')).toBeVisible();      // hata-115: the Demo load has finished (a farm switch closes an open sheet and rebuilds the screen)
  await page.locator('nav.tabs [data-tab="more"]').click();
  await openWorkerView(page);
  await page.getByTestId('worker-tab-harvest').click();
  await page.getByTestId('harvest-chip').filter({ hasText: 'Σπανάκι' }).first().click();
  await page.getByTestId('harvest-more').click();
  for (const id of ['harvest-dest-store', 'harvest-dest-dispatch']) {
    expect((await page.getByTestId(id).boundingBox())?.height ?? 0).toBeGreaterThanOrEqual(56);
  }
  await expect(page.getByTestId('harvest-recv-name')).toHaveCount(0);
  await page.getByTestId('harvest-dest-dispatch').click();
  await expect(page.getByTestId('harvest-dest-dispatch')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByTestId('harvest-recv-name')).toHaveCount(0);   // hata-68: the receiver is the owner's, never asked on a worker screen
  await expect(page.getByTestId('harvest-recv-phone')).toHaveCount(0);
  await expect(page.getByTestId('worker-app').locator('input[type="tel"]')).toHaveCount(0);
  const read = () => page.evaluate(() => new Promise<{ settings: unknown; rowsWithField: number }>((res) => {
    const r = indexedDB.open('aloni');
    r.onsuccess = () => {
      const tx = r.result.transaction(['settings', 'job_harvest']);
      const s = tx.objectStore('settings').getAll(); const h = tx.objectStore('job_harvest').getAll();
      tx.oncomplete = () => res({
        settings: (s.result as Array<{ key?: string; id?: string; value: unknown }>).filter((x) => String(x.key ?? x.id).startsWith('harvest_dest:')).map((x) => x.value),
        rowsWithField: (h.result as Array<Record<string, unknown>>).filter((x) => 'destination' in x || 'receiver_phone' in x).length,
      });
    };
  }));
  const before = (await read()).rowsWithField;       // the Demo's own fictional harvests already carry a destination
  await page.getByTestId('harvest-save').click();
  await expect(page.getByTestId('harvest-saved-line')).toBeVisible();
  const saved = await read();
  expect(JSON.stringify(saved.settings)).toContain('dispatch');       // the choice itself is kept
  expect(JSON.stringify(saved.settings)).not.toMatch(/"(name|phone)"/);  // no receiver name or phone on the worker's phone
  expect(saved.rowsWithField).toBe(before);           // the new row carries no destination column
});
