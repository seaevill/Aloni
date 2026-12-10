import { expect, test } from '@playwright/test';
import { athensInput, installClock } from './helpers/clock';
import { iphone } from './helpers/iphone';
import { TEST_NOW } from '../helpers/clock';
import { openWorkerView } from './helpers/tabs';

// hata-5 (P0): the end time of a worker's «Έγινε» is the moment of the press, not the moment the screen was opened.
// PHI/REI count from the end time: a stale end time would open a field too early and write a wrong Μητρώο.
test('worker «Έγινε»: the end time is the moment of the press, even hours after the screen opened', async ({ page }) => {
  await installClock(page);
  await iphone(page);
  await page.getByTestId('empty-state').locator('button').nth(1).click();
  await expect(page.getByTestId('today-counts')).toBeVisible();
  await page.evaluate(() => new Promise<void>((done) => { const r = indexedDB.open('aloni'); r.onsuccess = () => { const tx = r.result.transaction(['job_spray'], 'readwrite'); tx.objectStore('job_spray').clear(); tx.oncomplete = () => done(); }; }));
  await page.locator('nav.tabs [data-tab="more"]').click();
  await openWorkerView(page);
  const job = page.getByTestId('worker-job').first();
  await expect(job.getByTestId('job-done')).toBeVisible();   // the screen is open: its clock reading is taken here
  await page.clock.setSystemTime(Date.parse(TEST_NOW) + 4 * 3_600_000);   // four hours pass on the open screen
  await job.getByTestId('job-done').click();
  const now = await athensInput(page);
  await expect(page.getByTestId('worker-time')).toHaveValue(now);
  expect(now).not.toBe(await athensInput(page, -4 * 3_600_000));
  // the chips count back from that end time (never from the stale one)
  await page.getByTestId('start-chips').getByRole('button', { name: 'πριν από 1 ώρα' }).click();
  await expect(page.getByTestId('worker-start')).toHaveValue(await athensInput(page, -3_600_000));
  // closing and opening again takes a NEW reading
  await page.getByTestId('job-back').click();
  await page.clock.setSystemTime(Date.parse(TEST_NOW) + 5 * 3_600_000);
  await job.getByTestId('job-done').click();
  await expect(page.getByTestId('worker-time')).toHaveValue(await athensInput(page));
});
