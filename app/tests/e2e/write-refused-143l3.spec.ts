import { expect, test, type Page } from '@playwright/test';
import { iphone } from './helpers/iphone';
import { setup } from './helpers/farm';
import { rowsOf } from './helpers/refuse-write';
import { openInfo } from './helpers/info';

// hata-143l (part 3): «Αντίγραφο» (account sheet → backup). Building the backup READS the farm; when that read is refused, `exportBackupNow` rejected and the tap ended as an uncaught rejection: no file, no
// question, no word. Nothing false was ever shown (the «backup done» line needs the file AND «Το αποθήκευσα»), so the hole was silence only. Now it says «Κάτι πήγε στραβά. Δοκιμάστε ξανά.»; no file is handed
// over, no question is asked, no backup is counted; the next tap works. The refusal comes from the test side only (every read of one store; the app has no hook). A resilience test is never retried.
test.describe.configure({ retries: 0 });
test.use({ viewport: { width: 375, height: 812 } });

const SAID = 'Κάτι πήγε στραβά. Δοκιμάστε ξανά.';
const BREAK_READ = (store: string) => `(() => {
  const bad = (self) => { const n = (self.objectStore ? self.objectStore.name : self.name); if (sessionStorage.getItem('__breakRead') === '1' && n === ${JSON.stringify(store)}) throw new DOMException('read refused by the test', 'UnknownError'); };
  for (const [proto, names] of [[IDBIndex.prototype, ['getAll', 'openCursor', 'openKeyCursor', 'get', 'count']], [IDBObjectStore.prototype, ['getAll', 'openCursor', 'get', 'count']]]) {
    for (const m of names) { const orig = proto[m]; proto[m] = function (...a) { bad(this); return orig.apply(this, a); }; }
  }
})();`;
const setting = async (page: Page, key: string) => (await rowsOf<{ key: string; value: unknown }>(page, 'settings')).find((r) => r.key === key)?.value;

test('backup: a refused read says so, hands over no file, asks no «saved?» question and counts no backup; the next tap works', async ({ page }) => {
  await page.addInitScript(BREAK_READ('parcels'));
  const errors = await iphone(page);
  await setup(page, false);
  await page.locator('nav.tabs [data-tab="more"]').click();
  await openInfo(page);
  await page.getByTestId('account-open').click();
  const sheet = page.getByTestId('sheet-account');
  let downloads = 0;
  page.on('download', () => { downloads += 1; });
  const before = await setting(page, 'last_backup_at');
  await page.evaluate(() => sessionStorage.setItem('__breakRead', '1'));
  await sheet.getByTestId('account-backup').click();
  await expect.soft(sheet.getByTestId('save-failed')).toHaveText(SAID);
  await expect.soft(sheet.getByTestId('backup-confirm')).toHaveCount(0);                    // no «did you save it?» for a file that was never made
  await expect.soft(sheet.getByTestId('account-backup-done')).toHaveCount(0);               // never «backup done» when it is not true
  await expect.soft(sheet.getByTestId('account-backup')).toBeEnabled();
  expect.soft(downloads).toBe(0);
  expect.soft(await setting(page, 'last_backup_at')).toBe(before);
  expect(test.info().errors).toEqual([]);                                                   // the soft checks above: all of them must hold
  expect(errors.filter((e) => !e.includes('read refused'))).toEqual([]);                    // (the refused reads of the screens under it are theirs; the point is no uncaught rejection from the tap)
  await page.evaluate(() => sessionStorage.removeItem('__breakRead'));                      // control: the same tap now works
  const download = page.waitForEvent('download');
  await sheet.getByTestId('account-backup').click();
  await download;
  await expect(sheet.getByTestId('backup-confirm')).toBeVisible();
  await expect(sheet.getByTestId('save-failed')).toHaveCount(0);
  await sheet.getByTestId('backup-confirm-yes').click();
  await expect(sheet.getByTestId('account-backup-done')).toBeVisible();
  expect(typeof (await setting(page, 'last_backup_at'))).toBe('string');
  await page.goto('about:blank');
});
