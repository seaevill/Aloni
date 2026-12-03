import { expect, test, type Page } from '@playwright/test';
import { iphone } from './helpers/iphone';
import { openSettings, goTab } from './helpers/tabs';
import { fixClock } from './helpers/clock';
import { pickWorkerLang } from './helpers/worker-lang';
import { loadDemoAndSettle } from './helpers/demo';

// tp-1: the worker's page opens with the SAME re-entry line the owner has on Σήμερα (ev-24): every field sprayed today whose re-entry period still runs, above the jobs.
// Signed label only; a missing/unsigned one says «άγνωστο» and never a time.
async function workerNikos(page: Page): Promise<void> {
  await page.setViewportSize({ width: 375, height: 812 });
  await fixClock(page);
  await iphone(page);
  await openSettings(page);
  await loadDemoAndSettle(page, 'demo-season-load');
  await expect(page.getByTestId('demo-banner')).toBeVisible();
}
const openWorker = async (page: Page) => { await goTab(page, 'more'); await page.getByTestId('open-worker-view').click(); await page.getByRole('button', { name: 'Νίκος' }).click(); await expect(page.getByTestId('worker-app')).toBeVisible(); };

test('the worker sees «Επανείσοδος» for the field sprayed today, the same text as the owner, above the jobs', async ({ page }) => {
  await workerNikos(page);
  await goTab(page, 'today');
  const owner = await page.getByTestId('rei-line').first().innerText();
  expect(owner).toContain('Πευκάκια');
  await openWorker(page);
  const line = page.getByTestId('worker-rei-line').first();
  await expect(line).toBeVisible();
  await expect(line).toHaveAttribute('data-state', 'running');
  await expect(line).toContainText('Πευκάκια');
  await expect(line).toContainText('Επανείσοδος έως');
  expect((await line.innerText()).trim()).toBe(owner.trim());
  const rei = (await page.getByTestId('worker-rei').boundingBox())!; const jobs = (await page.getByTestId('worker-job').first().boundingBox())!;
  expect(rei.y + rei.height, 'the re-entry block is above the first job').toBeLessThanOrEqual(jobs.y);
});

test('escape attempt: with the label UNSIGNED the worker line says «άγνωστο» and shows no time', async ({ page }) => {
  await workerNikos(page);
  await page.evaluate(() => new Promise<void>((done) => {
    const r = indexedDB.open('aloni');
    r.onsuccess = () => {
      const tx = r.result.transaction(['label_uses'], 'readwrite'); const st = tx.objectStore('label_uses'); const all = st.getAll();
      all.onsuccess = () => { for (const l of all.result as Array<Record<string, unknown>>) st.put({ ...l, sign_off: null }); };
      tx.oncomplete = () => { r.result.close(); done(); };
    };
  }));
  await page.reload();
  await openWorker(page);
  const line = page.getByTestId('worker-rei-line').first();
  await expect(line).toHaveAttribute('data-state', 'unknown');
  await expect(line).toContainText('Επανείσοδος: άγνωστο');
  expect(await line.innerText()).not.toMatch(/\d{1,2}:\d{2}/);
});

test('in Hindi the line carries its Greek original too (a safety text)', async ({ page }) => {
  await workerNikos(page);
  await openWorker(page);
  await pickWorkerLang(page, 'हिन्दी');
  const line = page.getByTestId('worker-rei-line').first();
  await expect(line).toContainText('Επανείσοδος έως');
  await expect(line).toContainText('Πευκάκια');
});
