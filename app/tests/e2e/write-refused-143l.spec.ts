import { expect, test, type Page } from '@playwright/test';
import { iphone } from './helpers/iphone';
import { setup } from './helpers/farm';
import { REFUSE_WRITE, refuseWrite } from './helpers/refuse-write';

// hata-143l (part 1): three small owner flows whose write could be refused without a word. A refusal now says «Κάτι πήγε στραβά. Δοκιμάστε ξανά.» where the person is looking; nothing changes; the next tap works.
//   «Το αποθήκευσα» (BackupConfirm): the backup time is not written → the dialog stays, now with the message.
//   Info → «Αναφορά σφάλματος» → clear: the log stays, now with the message.
//   Info → «Διαγραφή λογαριασμού» → wipe: the phone's database is NOT dropped; the app must still work (Dexie closes the connection before it deletes) and say so; localStorage is untouched.
// The refusal comes from the test side only (no app hook): puts into one settings key, or `indexedDB.deleteDatabase`. A resilience test is never retried.
test.describe.configure({ retries: 0 });
test.use({ viewport: { width: 375, height: 812 } });

const SAID = 'Κάτι πήγε στραβά. Δοκιμάστε ξανά.';
const REFUSE_DELETE = `(() => {
  const orig = indexedDB.deleteDatabase.bind(indexedDB);
  indexedDB.deleteDatabase = (name) => { if (sessionStorage.getItem('__refuseDelete') === '1') throw new DOMException('delete refused by the test', 'UnknownError'); return orig(name); };
})();`;
/** The rows of one store, read straight from IndexedDB; the connection is CLOSED again (an open one would block the wipe's deleteDatabase, which is what the app's «close the other tabs» message is about). */
const rowsOf = <T = Record<string, unknown>>(page: Page, store: string): Promise<T[]> => page.evaluate((s) => new Promise<T[]>((res) => { const r = indexedDB.open('aloni'); r.onsuccess = () => { const q = r.result.transaction(s).objectStore(s).getAll(); q.onsuccess = () => { r.result.close(); res(q.result as T[]); }; }; }), store);
const setting = async (page: Page, key: string) => (await rowsOf<{ key: string; value: unknown }>(page, 'settings')).find((r) => r.key === key)?.value;

async function openAccount(page: Page) {
  await page.locator('nav.tabs [data-tab="more"]').click();
  await page.getByTestId('open-info').click();
  await page.getByTestId('account-open').click();
  return page.getByTestId('sheet-account');
}
async function startBackup(page: Page, sheet: ReturnType<Page['getByTestId']>) {
  const download = page.waitForEvent('download');
  await sheet.getByTestId('account-backup').click();
  await download;
}

test('«Το αποθήκευσα»: a refused write of the backup time says so, the dialog stays and no backup is counted; the next tap counts it once', async ({ page }) => {
  await page.addInitScript(REFUSE_WRITE);
  const errors = await iphone(page);
  await setup(page, false);
  const sheet = await openAccount(page);
  await startBackup(page, sheet);
  const panel = sheet.getByTestId('backup-confirm');
  const before = await setting(page, 'last_backup_at');
  await refuseWrite(page, { store: 'settings', keyPrefix: 'last_backup_at' });
  await sheet.getByTestId('backup-confirm-yes').click();
  await expect.soft(panel.getByTestId('save-failed')).toHaveText(SAID);
  await expect.soft(panel).toBeVisible();
  await expect.soft(sheet.getByTestId('backup-confirm-yes')).toBeEnabled();
  await expect.soft(sheet.getByTestId('account-backup-done')).toHaveCount(0);
  expect.soft(await setting(page, 'last_backup_at')).toBe(before);
  expect(test.info().errors).toEqual([]);                                  // the soft checks above: all of them must hold
  await refuseWrite(page, undefined);                                      // control: the same tap now works, exactly once
  await sheet.getByTestId('backup-confirm-yes').click();
  await expect(sheet.getByTestId('account-backup-done')).toBeVisible();
  await expect(panel).toHaveCount(0);
  expect(typeof (await setting(page, 'last_backup_at'))).toBe('string');
  expect(errors).toEqual([]);
  await page.goto('about:blank');
});

test('Αναφορά σφάλματος → clear: a refused write says so and the log stays; the next tap clears it', async ({ page }) => {
  await page.addInitScript(REFUSE_WRITE);
  const errors = await iphone(page);
  await page.evaluate(() => { setTimeout(() => { throw new Error('test boom'); }, 0); });
  await page.waitForTimeout(600);
  await page.locator('nav.tabs [data-tab="more"]').click();
  await page.getByTestId('open-info').click();
  const box = page.getByTestId('error-report');
  await expect(box.getByTestId('error-count')).toContainText('1 σφάλματα');
  const entries = async () => ((await setting(page, 'error_log')) as unknown[] | undefined)?.length ?? 0;
  expect(await entries()).toBe(1);
  await refuseWrite(page, { store: 'settings', keyPrefix: 'error_log' });
  await box.getByTestId('error-clear').click();
  await expect.soft(box.getByTestId('save-failed')).toHaveText(SAID);
  await expect.soft(box.getByTestId('error-count')).toContainText('1 σφάλματα');
  await expect.soft(box.getByTestId('error-clear')).toBeEnabled();
  expect.soft(await entries()).toBe(1);
  expect(test.info().errors).toEqual([]);
  await refuseWrite(page, undefined);                                      // control
  await box.getByTestId('error-clear').click();
  await expect(box.getByTestId('error-count')).toContainText('Δεν έχει καταγραφεί');
  await expect(box.getByTestId('save-failed')).toHaveCount(0);
  expect(await entries()).toBe(0);
  expect(errors.filter((e) => !e.includes('test boom'))).toEqual([]);
  await page.goto('about:blank');
});

test('wipe «Διαγραφή»: a refused delete says so, keeps the data, leaves the app working and localStorage untouched; the next tap wipes the phone', async ({ page }) => {
  await page.addInitScript(REFUSE_WRITE);
  await page.addInitScript(REFUSE_DELETE);
  const errors = await iphone(page);
  await setup(page, false);
  const sheet = await openAccount(page);
  await startBackup(page, sheet);
  await sheet.getByTestId('backup-confirm-yes').click();
  await expect(sheet.getByTestId('account-backup-done')).toBeVisible();
  await sheet.getByTestId('account-typed').fill('Το κτήμα μου');
  const wipe = sheet.getByTestId('account-wipe');
  await expect(wipe).toBeEnabled();
  const parcels = async () => (await rowsOf(page, 'parcels')).length;
  expect(await parcels()).toBe(1);
  const url = page.url();
  await page.evaluate(() => sessionStorage.setItem('__refuseDelete', '1'));
  await wipe.click();
  await expect.soft(sheet.getByTestId('save-failed')).toHaveText(SAID);
  await expect.soft(wipe).toBeEnabled();
  expect.soft(page.url()).toBe(url);                                       // no navigation
  expect.soft(await parcels()).toBe(1);                                    // nothing was deleted
  expect.soft(await page.evaluate(() => localStorage.getItem('onboarding_seen'))).toBe('1');   // localStorage is cleared only after the database is gone
  // the app is still alive: a write through its own database connection works (Dexie closes the connection before it deletes and must be able to open again)
  const at = await setting(page, 'last_backup_at');
  await startBackup(page, sheet);
  await sheet.getByTestId('backup-confirm-yes').click();
  await expect.soft(sheet.getByTestId('backup-confirm')).toHaveCount(0);
  expect.soft(await setting(page, 'last_backup_at')).not.toBe(at);
  expect(test.info().errors).toEqual([]);
  await page.evaluate(() => sessionStorage.removeItem('__refuseDelete'));   // control: the same tap now wipes the phone
  await sheet.getByTestId('account-typed').fill('Το κτήμα μου');
  await wipe.click();
  await expect(page.getByTestId('onboarding')).toBeVisible({ timeout: 20_000 });
  expect(errors.filter((e) => !e.includes('Failed to load'))).toEqual([]);
});
