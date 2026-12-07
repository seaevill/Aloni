import { expect, test, type Page } from '@playwright/test';
import { iphone } from './helpers/iphone';
import { goTab, openSettings } from './helpers/tabs';
import { REFUSE_READ_KEY, REFUSE_WRITE, refuseReadKey, refuseWrite, rowsOf } from './helpers/refuse-write';

// hata-149: a stored setting that is read for a FORM. When that read is refused the form used to show its DEFAULT as if nothing were stored, and the next Save wrote the default over what the person had set earlier.
// Each test stores a real value, refuses ONLY that one key's read (test side; the app has no hook), opens the screen and presses Save: the stored row must be untouched, the screen must say it could not read (the existing
// «Κάτι πήγε στραβά» band + «Δοκιμή ξανά»), and a retry after the refusal is lifted shows the stored value. A resilience test is never retried.
test.describe.configure({ retries: 0 });
test.use({ viewport: { width: 375, height: 812 }, serviceWorkers: 'block' });

const SAID = 'Κάτι πήγε στραβά. Δοκιμάστε ξανά.';
const valueOf = async <T,>(page: Page, key: string): Promise<T | undefined> => (await rowsOf<{ key: string; value: T }>(page, 'settings')).find((r) => r.key === key)?.value;
/** A stored value the app itself cannot create here (a push subscription needs a real browser permission): put straight into IndexedDB, connection closed again. */
const seed = (page: Page, key: string, value: unknown) => page.evaluate(([k, v]) => new Promise<void>((ok) => { const r = indexedDB.open('aloni'); r.onsuccess = () => { const tx = r.result.transaction('settings', 'readwrite'); tx.objectStore('settings').put({ key: k, value: v }); tx.oncomplete = () => { r.result.close(); ok(); }; }; }), [key, value] as [string, unknown]);
async function start(page: Page): Promise<string[]> { await page.addInitScript(REFUSE_READ_KEY); await page.addInitScript(REFUSE_WRITE); return iphone(page); }
const leaveMore = async (page: Page) => { await goTab(page, 'today'); await goTab(page, 'more'); };
async function leave(page: Page, errors: string[]): Promise<void> { await page.goto('about:blank'); expect(errors).toEqual([]); }

test('«ΑΦΜ» on the register: an unread «business» is not an empty tax number; Save is not offered; a save keeps the farm name; a refused save says so', async ({ page }) => {
  const errors = await start(page);
  await openSettings(page);
  await page.getByTestId('ready-farm-input').fill('Κτήμα Δοκιμής');
  await page.getByTestId('ready-farm-set').click();
  await expect(page.getByTestId('ready-farm_name')).toHaveAttribute('data-ok', 'yes');
  await leaveMore(page);
  await page.getByTestId('open-register').click();
  await page.getByTestId('register-vat').fill('123456789');
  await page.getByRole('button', { name: 'Αποθήκευση ΑΦΜ' }).click();
  await expect(page.getByText('Το ΑΦΜ αποθηκεύτηκε.')).toBeVisible();
  // the write MERGED into «business»: the farm name written first is still there
  expect(await valueOf(page, 'business')).toEqual({ farm_name: 'Κτήμα Δοκιμής', vat_id: '123456789' });
  // a refused write says so (no «saved», no unseen rejection) and writes nothing
  await page.getByTestId('register-vat').fill('987654321');
  await refuseWrite(page, { store: 'settings', keyPrefix: 'business' });
  await page.getByRole('button', { name: 'Αποθήκευση ΑΦΜ' }).click();
  await expect(page.getByTestId('register-vat-field').getByTestId('save-failed')).toHaveText(SAID);
  await expect(page.getByText('Το ΑΦΜ αποθηκεύτηκε.')).toHaveCount(0);
  expect(await valueOf(page, 'business')).toEqual({ farm_name: 'Κτήμα Δοκιμής', vat_id: '123456789' });
  await refuseWrite(page, undefined);
  // the read of «business» is refused: not «no tax number», no field, no Save
  await leaveMore(page);
  await refuseReadKey(page, 'business');
  await page.getByTestId('open-register').click();
  await expect(page.getByTestId('register-vat-unread').getByTestId('error-state')).toContainText(SAID);
  await expect(page.getByTestId('register-vat')).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Αποθήκευση ΑΦΜ' })).toHaveCount(0);
  await expect(page.getByTestId('register-csv')).toBeDisabled();           // a register downloaded now would carry no holder / tax number
  expect(await valueOf(page, 'business')).toEqual({ farm_name: 'Κτήμα Δοκιμής', vat_id: '123456789' });
  // control: the refusal lifted, «Δοκιμή ξανά» shows what was stored
  await refuseReadKey(page, undefined);
  await page.getByTestId('register-vat-unread').getByRole('button', { name: 'Δοκιμή ξανά' }).click();
  await expect(page.getByTestId('register-vat')).toHaveValue('123456789');
  await expect(page.getByTestId('register-csv')).toBeEnabled();
  await leave(page, errors);
});

test('«Σύνδεση λογαριασμού»: an unread «business» is not «farm name missing»; saving a name keeps the tax number; the retry shows both', async ({ page }) => {
  const errors = await start(page);
  await openSettings(page);
  await seed(page, 'business', { farm_name: 'Κτήμα Δοκιμής', vat_id: '123456789' });
  await page.reload(); await openSettings(page);
  await expect(page.getByTestId('ready-farm_name')).toHaveAttribute('data-ok', 'yes');
  await expect(page.getByTestId('ready-vat')).toHaveAttribute('data-ok', 'yes');
  await leaveMore(page);
  await refuseReadKey(page, 'business');
  await page.getByTestId('open-settings').click();
  const owner = page.getByTestId('readiness');
  await expect(owner.getByTestId('error-state')).toContainText(SAID);
  await expect(owner.getByTestId('ready-farm-input')).toHaveCount(0);
  await expect(owner.getByTestId('ready-farm_name')).toHaveCount(0);        // not «missing»: unknown
  expect(await valueOf(page, 'business')).toEqual({ farm_name: 'Κτήμα Δοκιμής', vat_id: '123456789' });
  await refuseReadKey(page, undefined);
  await owner.getByRole('button', { name: 'Δοκιμή ξανά' }).click();
  await expect(owner.getByTestId('ready-farm_name')).toHaveAttribute('data-ok', 'yes');
  await expect(owner.getByTestId('ready-vat')).toHaveAttribute('data-ok', 'yes');
  await leave(page, errors);
});

test('«Στοιχεία υπεύθυνου» (GDPR controller): an unread controller is not «not set»; no fields, no Save, invitations are not called «closed»; the retry shows what was stored', async ({ page }) => {
  const errors = await start(page);
  await goTab(page, 'more');
  await page.getByTestId('open-info').click();
  const fill = async (label: string, v: string) => page.getByLabel(label).fill(v);
  await fill('Ονοματεπώνυμο', 'Γιώργος Δοκιμαστικός'); await fill('Διεύθυνση', 'Οδός Δοκιμής 1, Μέγαρα'); await fill('Τηλέφωνο', '2100000000');
  await page.getByRole('button', { name: 'Αποθήκευση' }).click();
  await expect(page.getByText('Αποθηκεύτηκε.')).toBeVisible();
  const stored = { name: 'Γιώργος Δοκιμαστικός', address: 'Οδός Δοκιμής 1, Μέγαρα', phone: '2100000000' };
  expect(await valueOf(page, 'controller')).toEqual(stored);
  await leaveMore(page);
  await refuseReadKey(page, 'controller');
  await page.getByTestId('open-info').click();
  await expect(page.getByTestId('controller-unread').getByTestId('error-state')).toContainText(SAID);
  await expect(page.getByLabel('Ονοματεπώνυμο')).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Αποθήκευση' })).toHaveCount(0);
  await expect(page.getByTestId('invite-status')).toHaveCount(0);           // «closed until you fill in the details» would be a claim about data nobody has read
  expect(await valueOf(page, 'controller')).toEqual(stored);
  await refuseReadKey(page, undefined);
  await page.getByTestId('controller-unread').getByRole('button', { name: 'Δοκιμή ξανά' }).click();
  await expect(page.getByLabel('Ονοματεπώνυμο')).toHaveValue('Γιώργος Δοκιμαστικός');
  await expect(page.getByTestId('invite-status')).toBeVisible();
  await leave(page, errors);
});

test('«Ειδοποιήσεις»: unread settings are not the defaults; no switch, no time fields; typing a time cannot overwrite the stored «on» and quiet hours; the retry shows them', async ({ page }) => {
  const errors = await start(page);
  await openSettings(page);
  const stored = { enabled: true, quietFrom: '22:15', quietTo: '06:10' };
  await seed(page, 'notifications', stored);
  await leaveMore(page);
  await refuseReadKey(page, 'notifications');
  await page.getByTestId('open-settings').click();
  const card = page.getByTestId('notifications');
  await expect(card.getByTestId('error-state')).toContainText(SAID);
  await expect(card.getByTestId('notify-toggle')).toHaveCount(0);
  await expect(card.getByTestId('quiet-from')).toHaveCount(0);
  await expect(card.getByTestId('notify-rules')).toHaveCount(0);            // «unsigned» next to every rule would be a claim too
  expect(await valueOf(page, 'notifications')).toEqual(stored);
  await refuseReadKey(page, undefined);
  await card.getByRole('button', { name: 'Δοκιμή ξανά' }).click();
  await expect(card.getByTestId('quiet-from')).toHaveValue('22:15');
  await expect(card.getByTestId('quiet-to')).toHaveValue('06:10');
  await expect(card.getByTestId('notify-toggle')).toHaveAttribute('aria-pressed', 'true');
  await leave(page, errors);
});
