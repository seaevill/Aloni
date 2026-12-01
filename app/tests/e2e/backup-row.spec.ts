import { expect, test } from '@playwright/test';
import { iphone } from './helpers/iphone';
import { openSettings } from './helpers/tabs';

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
  await page.getByTestId('demo-load').click();
  await page.locator('nav.tabs [data-tab="today"]').click();
  await expect(page.getByTestId('backup-stale')).toHaveCount(0);
});
