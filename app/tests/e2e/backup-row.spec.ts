import { expect, test } from '@playwright/test';
import { iphone } from './helpers/iphone';
import { openSettings } from './helpers/tabs';
import { loadDemoAndSettle } from './helpers/demo';

// tp-2: the backup-age row on Σήμερα (real farm with something to lose; one tap to the backup page; never on the Demo).
async function saveController(page: import('@playwright/test').Page): Promise<void> {
  await page.locator('nav.tabs [data-tab="more"]').click();
  await page.getByTestId('open-info').click();
  const inputs = page.locator('input.input');
  await inputs.nth(0).fill('Test Person'); await inputs.nth(1).fill('Test street 1'); await inputs.nth(2).fill('+30 000 0000000');
  await page.getByRole('button', { name: 'Αποθήκευση' }).click();
  await expect(page.getByTestId('sync-chip')).toContainText('Αποθηκεύτηκε στο τηλέφωνο');
  await page.getByRole('button', { name: 'Επιστροφή' }).click();
  await page.locator('nav.tabs [data-tab="today"]').click();
}

test('the row shows on Σήμερα, opens the backup page, goes after a backup, returns 8 days later', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-11-23T10:00:00Z'));
  await iphone(page);
  await expect(page.getByTestId('backup-stale')).toHaveCount(0);       // an empty real farm has nothing to lose
  await saveController(page);
  await expect(page.getByTestId('backup-stale')).toBeVisible();        // something on the phone, no backup ever
  await page.getByTestId('backup-stale-go').click();
  await expect(page.getByTestId('backup-note')).toContainText('ποτέ'); // the backup page itself
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Εξαγωγή αντιγράφου' }).click();
  await download;
  await page.getByTestId('backup-confirm-yes').click();                // hata-52: only «Το αποθήκευσα» counts the backup
  await expect(page.getByTestId('backup-stale')).toHaveCount(0);       // backed up just now
  await page.clock.setFixedTime(new Date('2026-12-01T10:00:00Z'));     // 8 days later
  await page.reload();
  await expect(page.getByTestId('backup-stale')).toBeVisible();
});

test('escape attempt: on the Demo farm the row never shows, even with no backup', async ({ page }) => {
  await iphone(page);
  await saveController(page);
  await expect(page.getByTestId('backup-stale')).toBeVisible();
  await openSettings(page);
  await loadDemoAndSettle(page);
  await page.locator('nav.tabs [data-tab="today"]').click();
  await expect(page.getByTestId('backup-stale')).toHaveCount(0);
});

// hata-52 (QA F2): the file starting to download is not the backup being saved (on iPhone the save sheet can be cancelled).
test('a download nobody confirmed does not count: the row stays; «Το αποθήκευσα» removes it', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-11-23T10:00:00Z'));
  await iphone(page);
  await saveController(page);
  await page.getByTestId('backup-stale-go').click();
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Εξαγωγή αντιγράφου' }).click();
  await download;
  await expect(page.getByTestId('backup-confirm')).toContainText('aloni-backup-2026-11-23.json');   // file name + size are shown
  await expect(page.getByTestId('backup-note')).toContainText('ποτέ');                                // still no backup on record
  await expect(page.getByTestId('backup-stale')).toBeVisible();                                      // nothing confirmed: the reminder stays
  await page.reload();
  await expect(page.getByTestId('backup-stale')).toBeVisible();                                      // and it survives a reload
  await page.getByTestId('backup-stale-go').click();
  const again = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Εξαγωγή αντιγράφου' }).click();
  await again;
  await page.getByTestId('backup-confirm-retry').click();                                           // «Δεν αποθηκεύτηκε / ξανά»: downloads again, still not counted
  await page.waitForEvent('download');
  await expect(page.getByTestId('backup-stale')).toBeVisible();
  await page.getByTestId('backup-confirm-yes').click();
  await expect(page.getByTestId('backup-stale')).toHaveCount(0);
  await expect(page.getByTestId('backup-note')).not.toContainText('ποτέ');
});
