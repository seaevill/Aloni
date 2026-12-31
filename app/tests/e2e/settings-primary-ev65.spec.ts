import { expect, test, type Page } from '@playwright/test';
import { iphone } from './helpers/iphone';
import { openSettings } from './helpers/tabs';
import { openInfo } from './helpers/info';

test.use({ viewport: { width: 375, height: 812 } });

// ev-65 (5), from the #1218 guard NIT 1: Ρυθμίσεις has ONE primary button (settings-v2.spec), with ONE deliberate exception: while the backup question is open
// («Το αποθήκευσα» = the only way forward, and not destructive) it is the second primary. The exception is pinned here, so a third one, or the exception staying after the question closes, is seen.
// Same count as settings-v2.spec: visible, enabled `.btn` that is not secondary, quiet or danger.
async function primaries(page: Page, root: string): Promise<string[]> {
  return page.evaluate((sel) => [...document.querySelectorAll<HTMLElement>(`${sel} .btn`)]
    .filter((b) => { const r = b.getBoundingClientRect(); return r.width > 0 && r.height > 0; })
    .filter((b) => !b.classList.contains('secondary') && !b.classList.contains('quiet') && !b.classList.contains('danger') && !b.hasAttribute('disabled'))
    .map((b) => b.dataset.testid ?? (b.textContent ?? '').trim()), root);
}

test('Ρυθμίσεις: with the backup question open there are exactly two primaries and the second is «Το αποθήκευσα»; after it closes, one again', async ({ page }) => {
  await iphone(page);
  await openSettings(page);
  expect(await primaries(page, 'main')).toEqual(['demo-load']);

  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Εξαγωγή αντιγράφου' }).click();
  await download;
  await expect(page.getByTestId('backup-confirm')).toBeVisible();
  expect(await primaries(page, 'main')).toEqual(['demo-load', 'backup-confirm-yes']);       // (a) the exception: exactly two, the second is «Το αποθήκευσα»
  expect(await page.getByTestId('backup-confirm-retry').evaluate((e) => e.classList.contains('secondary'))).toBe(true);   // «ξανά» stays quiet, it is not a third

  await page.evaluate(() => { const b = document.createElement('button'); b.className = 'btn'; b.dataset.testid = 'intruder'; b.textContent = 'x'; document.querySelector('main section')!.appendChild(b); });
  expect(await primaries(page, 'main')).toHaveLength(3);                                    // escape attempt: a third primary is seen by the same count
  await page.evaluate(() => document.querySelector('[data-testid="intruder"]')!.remove());

  await page.getByTestId('backup-confirm-yes').click();
  await expect(page.getByTestId('backup-confirm')).toHaveCount(0);
  expect(await primaries(page, 'main')).toEqual(['demo-load']);                             // (b) closed: one primary again
});

test('the delete-this-phone button is never a primary: shut, and open (backup confirmed, name typed)', async ({ page }) => {
  await iphone(page);
  await page.locator('nav.tabs [data-tab="more"]').click();
  await openInfo(page);
  await page.getByTestId('account-open').click();
  const sheet = page.getByTestId('sheet-account');
  const wipe = sheet.getByTestId('account-wipe');
  await expect(wipe).toBeDisabled();
  expect(await wipe.evaluate((e) => e.classList.contains('danger') && !e.classList.contains('secondary'))).toBe(true);
  expect(await primaries(page, '[data-testid="sheet-account"]')).not.toContain('account-wipe');   // (c) shut

  const download = page.waitForEvent('download');
  await sheet.getByTestId('account-backup').click();
  await download;
  expect(await primaries(page, '[data-testid="sheet-account"]')).toEqual(['backup-confirm-yes']);   // the question is the only primary here, the wipe is not
  await sheet.getByTestId('backup-confirm-yes').click();
  await sheet.getByTestId('account-typed').fill('Το κτήμα μου');
  await expect(wipe).toBeEnabled();
  expect(await primaries(page, '[data-testid="sheet-account"]')).not.toContain('account-wipe');   // (c) open: still not primary, it is danger
  expect(await wipe.evaluate((e) => e.classList.contains('danger'))).toBe(true);
});
