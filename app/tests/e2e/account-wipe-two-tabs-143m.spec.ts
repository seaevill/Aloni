import { expect, test } from '@playwright/test';
import { iphone } from './helpers/iphone';
import { setup } from './helpers/farm';
import { openInfo } from './helpers/info';

// hata-143m (#1124 NIT 3): «delete the data on this phone» while ANOTHER tab of the app is open on the same database. `deleteDatabase` waits for every open connection; if the other tab kept its connection the button would
// stay busy for ever. Dexie's own `versionchange` handler closes the other tab's connection, so the delete goes through. This test pins that (two pages, one context = one IndexedDB), and what the other tab then shows.
test.describe.configure({ retries: 0 });
test.use({ viewport: { width: 375, height: 812 } });

test('wipe with a second tab open: the delete is not blocked, the phone starts empty, the other tab can be reloaded', async ({ page, context }) => {
  await iphone(page);
  await setup(page, true);
  const other = await context.newPage();
  await other.goto('/');
  await expect(other.locator('nav.tabs')).toBeVisible();                                      // the second tab has the database open too
  await page.locator('nav.tabs [data-tab="more"]').click();
  await openInfo(page);
  await page.getByTestId('account-open').click();
  const sheet = page.getByTestId('sheet-account');
  await sheet.getByTestId('account-typed').fill('Το κτήμα μου');
  const download = page.waitForEvent('download');
  await sheet.getByTestId('account-backup').click();
  await download;
  await sheet.getByTestId('backup-confirm-yes').click();
  await expect(sheet.getByTestId('account-wipe')).toBeEnabled();
  await sheet.getByTestId('account-wipe').click();
  await expect(page.getByTestId('onboarding')).toBeVisible({ timeout: 20_000 });              // not stuck on «busy»
  await other.reload();
  await expect(other.getByTestId('onboarding')).toBeVisible({ timeout: 20_000 });             // the other tab sees the same empty phone
});
