import { expect, test, type Page } from '@playwright/test';
import { setup, spray } from './helpers/farm';
import { iphone } from './helpers/iphone';

// lp-11: the owner's «+ Ανάθεση» form shows the same re-entry line as Σήμερα for the field of the chosen planting. DISPLAY ONLY: the job can still be saved (lock decision ev-37, safety rules 2-3).
const open = async (page: Page) => { await page.getByTestId('job-open').click(); };

test('field sprayed today with a SIGNED label: choosing its planting shows «Επανείσοδος έως …»; the job is still saved', async ({ page }) => {
  await iphone(page);
  await setup(page, true);
  await spray(page);
  await page.getByTestId('spray-save').click();
  await expect(page.getByTestId('rei-line').first()).toContainText('Επανείσοδος έως');
  const today = (await page.getByTestId('rei-line').first().innerText()).trim();
  await open(page);
  await expect(page.getByTestId('job-rei')).toHaveCount(0);   // nothing chosen yet: no line
  await page.getByRole('button', { name: 'Σπανάκι · Κάτω Κάμπος' }).click();
  const line = page.getByTestId('job-rei-line');
  await expect(line).toHaveCount(1);
  await expect(line).toHaveAttribute('data-state', 'running');
  await expect(line).toContainText(today);   // the same text as the Σήμερα line
  if (process.env.SHOT) await page.screenshot({ path: process.env.SHOT });
  // escape attempt: the line must not block the job
  await page.getByRole('button', { name: 'Kocide 2000' }).click();
  await page.getByTestId('job-dose-same').click();
  await page.getByRole('button', { name: 'Γιώργος' }).click();
  await expect(page.getByTestId('job-save')).toBeEnabled();
  await page.getByTestId('job-save').click();
  await expect(page.getByTestId('job-saved')).toBeVisible();
  await expect(page.getByTestId('job-planned')).toHaveCount(1);
});

test('UNSIGNED label: the form line says «Επανείσοδος: άγνωστο» like Σήμερα (never free)', async ({ page }) => {
  await iphone(page);
  await setup(page, false);
  await spray(page);
  await page.getByTestId('spray-save').click();
  await open(page);
  await page.getByRole('button', { name: 'Σπανάκι · Κάτω Κάμπος' }).click();
  await expect(page.getByTestId('job-rei-line')).toContainText('Επανείσοδος: άγνωστο');
  await expect(page.getByTestId('job-rei-line')).toHaveAttribute('data-state', 'unknown');
  await expect(page.getByTestId('job-save')).toBeEnabled();
});

test('escape: a field with no REI (nothing sprayed) shows no line in the form', async ({ page }) => {
  await iphone(page);
  await setup(page, true);
  await open(page);
  await page.getByRole('button', { name: 'Σπανάκι · Κάτω Κάμπος' }).click();
  await expect(page.getByTestId('job-rei')).toHaveCount(0);
  await expect(page.getByTestId('job-rei-line')).toHaveCount(0);
});

// Codex P1: when the PARCELS read fails but plantings are readable, the owner can still choose a planting; reiToday then returns one unnamed «άγνωστο» line, which must reach the form (never «no line»).
const BREAK_PARCELS = `(() => {
  const bad = (self) => { const n = (self.objectStore ? self.objectStore.name : self.name); if (window.__breakRead && n === 'parcels') throw new DOMException('read refused by the test', 'UnknownError'); };
  for (const [proto, names] of [[IDBIndex.prototype, ['getAll', 'openCursor', 'openKeyCursor', 'get', 'count']], [IDBObjectStore.prototype, ['getAll', 'openCursor', 'get', 'count']]]) {
    for (const m of names) { const orig = proto[m]; proto[m] = function (...a) { bad(this); return orig.apply(this, a); }; }
  }
})();`;
test('escape: parcels unreadable, planting chosen: the form line says «Επανείσοδος: άγνωστο» and save stays enabled', async ({ page }) => {
  test.info().annotations.push({ type: 'note', description: 'a safety test is never retried' });
  await page.addInitScript(BREAK_PARCELS);
  await iphone(page);
  await setup(page, true);
  await spray(page);
  await page.getByTestId('spray-save').click();
  await expect(page.getByTestId('rei-line').first()).toBeVisible();
  await page.evaluate(() => { (window as unknown as { __breakRead: boolean }).__breakRead = true; });
  await open(page);
  await page.getByRole('button', { name: /^Σπανάκι/ }).click();
  await expect(page.getByTestId('job-rei-line')).toContainText('Επανείσοδος: άγνωστο');
  await expect(page.getByTestId('job-rei-line')).toHaveAttribute('data-state', 'unknown');
  await expect(page.getByTestId('job-save')).toBeEnabled();
});
