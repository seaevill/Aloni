import { expect, test, type Page } from '@playwright/test';
import { DEMO_FARM_ID } from '../../src/config';
import { iphone } from './helpers/iphone';
import { openCustomers, openSettings } from './helpers/tabs';
import { REFUSE_READ_KEY, refuseReadKey, rowsOf } from './helpers/refuse-write';

// hata-149 part 2. The same rule as part 1, on the screens it left: an unread stored value is not «nothing stored» (no field, no Save, the existing «Κάτι πήγε στραβά» band + «Δοκιμή ξανά»),
// and the stored row is never touched by the refusal. The refusal is made from the TEST side only (the app has no hook). A resilience test is never retried.
test.describe.configure({ retries: 0 });
test.use({ viewport: { width: 375, height: 812 }, serviceWorkers: 'block' });

const SAID = 'Κάτι πήγε στραβά. Δοκιμάστε ξανά.';
const UNSET = '[δεν έχει οριστεί]';
const valueOf = async <T,>(page: Page, key: string): Promise<T | undefined> => (await rowsOf<{ key: string; value: T }>(page, 'settings')).find((r) => r.key === key)?.value;
/** A stored value written straight into IndexedDB, connection closed again (as another tab or a sync would). */
const seed = (page: Page, key: string, value: unknown) => page.evaluate(([k, v]) => new Promise<void>((ok) => { const r = indexedDB.open('aloni'); r.onsuccess = () => { const tx = r.result.transaction('settings', 'readwrite'); tx.objectStore('settings').put({ key: k, value: v }); tx.oncomplete = () => { r.result.close(); ok(); }; }; }), [key, value] as [string, unknown]);
async function start(page: Page): Promise<string[]> { await page.addInitScript(REFUSE_READ_KEY); return iphone(page); }
async function demo(page: Page): Promise<string[]> {
  await page.addInitScript(REFUSE_READ_KEY);
  await page.clock.setFixedTime(new Date('2026-11-23T10:00:00Z'));
  const errors: string[] = []; page.on('pageerror', (e) => errors.push(String(e))); page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto('/');
  await page.getByTestId('empty-state').locator('button').nth(1).click();
  await expect(page.getByTestId('today-counts')).toBeVisible();
  return errors;
}
const leaveMore = async (page: Page) => { await page.locator('nav.tabs [data-tab="today"]').click(); await page.locator('nav.tabs [data-tab="more"]').click(); };
async function leave(page: Page, errors: string[]): Promise<void> { await page.goto('about:blank'); expect(errors).toEqual([]); }

test('«ΑΦΜ» on the register: the save merges with what is stored NOW, not with the copy the screen read when it opened', async ({ page }) => {
  const errors = await start(page);
  await openSettings(page);
  await seed(page, 'business', { farm_name: 'A', vat_id: '' });
  await leaveMore(page);
  await page.getByTestId('open-register').click();
  await expect(page.getByTestId('register-vat')).toHaveValue('');
  await seed(page, 'business', { farm_name: 'B', vat_id: '' });                  // another tab or a sync changes the name while the register is open
  await page.getByTestId('register-vat').fill('123456789');
  await page.getByRole('button', { name: 'Αποθήκευση ΑΦΜ' }).click();
  await expect(page.getByText('Το ΑΦΜ αποθηκεύτηκε.')).toBeVisible();
  expect(await valueOf(page, 'business')).toEqual({ farm_name: 'B', vat_id: '123456789' });
  await leave(page, errors);
});

test('an unread controller is not «[δεν έχει οριστεί]»: the privacy text says nothing until the controller has been read', async ({ page }) => {
  const errors = await start(page);
  await openSettings(page);                                                       // the database exists only once the app has opened it
  await seed(page, 'controller', { name: 'Γιώργος Δοκιμαστικός', address: 'Οδός Δοκιμής 1, Μέγαρα', phone: '2100000000' });
  await seed(page, 'business', { farm_name: 'Κτήμα Δοκιμής', vat_id: '123456789' });
  await page.reload();
  await page.locator('nav.tabs [data-tab="more"]').click();
  await page.getByTestId('open-info').click();
  await expect(page.getByTestId('info-privacy')).toContainText('Γιώργος Δοκιμαστικός');
  await leaveMore(page);
  await refuseReadKey(page, 'controller');
  await page.getByTestId('open-info').click();
  await expect(page.getByTestId('controller-unread').getByTestId('error-state')).toContainText(SAID);
  await expect(page.getByTestId('info-privacy')).toHaveCount(0);                  // not «Υπεύθυνος επεξεργασίας: [δεν έχει οριστεί]»: unknown is not «not set»
  await expect(page.locator('main')).not.toContainText(UNSET);
  await refuseReadKey(page, undefined);
  await page.getByTestId('controller-unread').getByRole('button', { name: 'Δοκιμή ξανά' }).click();
  await expect(page.getByTestId('info-privacy')).toContainText('Γιώργος Δοκιμαστικός');
  await leave(page, errors);
});

test('an unread tax number is not «[δεν έχει οριστεί]»: the register holder line says nothing until it has been read', async ({ page }) => {
  const errors = await start(page);
  await openSettings(page);                                                       // the database exists only once the app has opened it
  await seed(page, 'controller', { name: 'Γιώργος Δοκιμαστικός', address: 'Οδός Δοκιμής 1, Μέγαρα', phone: '2100000000' });
  await seed(page, 'business', { farm_name: 'Κτήμα Δοκιμής', vat_id: '123456789' });
  await page.reload();
  await page.locator('nav.tabs [data-tab="more"]').click();
  await refuseReadKey(page, 'business');
  await page.getByTestId('open-register').click();
  await expect(page.getByTestId('register-vat-unread').getByTestId('error-state')).toContainText(SAID);
  await expect(page.getByTestId('register-holder')).toHaveCount(0);               // not «Εκμετάλλευση: [δεν έχει οριστεί] · ΑΦΜ: [δεν έχει οριστεί]»
  await expect(page.locator('main')).not.toContainText(UNSET);
  await refuseReadKey(page, undefined);
  await page.getByTestId('register-vat-unread').getByRole('button', { name: 'Δοκιμή ξανά' }).click();
  await expect(page.getByTestId('register-holder')).toContainText('123456789');
  await leave(page, errors);
});

test('«Ρυθμίσεις» (days before a lot expires): an unread value is not an empty field; no field, no Save; the retry shows the stored value', async ({ page }) => {
  const errors = await start(page);
  await openSettings(page);
  await seed(page, 'soon_days', '9');
  await leaveMore(page);
  await refuseReadKey(page, 'soon_days');
  await page.getByTestId('open-settings').click();
  await expect(page.getByTestId('soon-unread').getByTestId('error-state')).toContainText(SAID);
  await expect(page.getByTestId('soon-days')).toHaveCount(0);
  expect(await valueOf(page, 'soon_days')).toBe('9');
  await refuseReadKey(page, undefined);
  await page.getByTestId('soon-unread').getByRole('button', { name: 'Δοκιμή ξανά' }).click();
  await expect(page.getByTestId('soon-days')).toHaveValue('9');
  await leave(page, errors);
});

test('«Νερό αυτή την εβδομάδα»: an unread Kc map is not «no Kc»; no edit button (a save would replace the Kc of every OTHER crop); the retry shows them', async ({ page }) => {
  const errors = await demo(page);
  const kcs = { 'crop-a': '0,7', 'crop-b': '0,9' };
  await seed(page, `kc:${DEMO_FARM_ID}`, kcs);
  await page.locator('nav.tabs [data-tab="parcels"]').click();
  await refuseReadKey(page, `kc:${DEMO_FARM_ID}`);
  await page.getByTestId('parcel-open').first().click();
  const card = page.getByTestId('water-card');
  await card.locator('summary').click();
  await expect(card.getByTestId('water-unread').getByTestId('error-state')).toContainText(SAID);
  await expect(card.getByTestId('water-kc-edit')).toHaveCount(0);
  expect(await valueOf(page, `kc:${DEMO_FARM_ID}`)).toEqual(kcs);
  await refuseReadKey(page, undefined);
  await card.getByTestId('water-unread').getByRole('button', { name: 'Δοκιμή ξανά' }).click();
  await expect(card.getByTestId('water-kc-edit').first()).toBeVisible();
  await leave(page, errors);
});

test('«Ρυθμός συγκομιδής»: an unread estimate map is not «no estimate»; no edit button (a save would replace the estimates of every OTHER crop); the retry shows it', async ({ page }) => {
  const errors = await demo(page);
  const plans = { 'crop-a': { crates: '12', end: '2026-12-11' }, 'crop-b': { crates: '30', end: '2026-12-20' } };
  await seed(page, `harvest_plan:${DEMO_FARM_ID}`, plans);
  await page.locator('nav.tabs [data-tab="crops"]').click();
  await refuseReadKey(page, `harvest_plan:${DEMO_FARM_ID}`);
  await page.getByTestId('crop-open').filter({ hasText: 'Σπανάκι' }).click();
  await page.getByTestId('crop-history').locator('summary').click();
  await expect(page.getByTestId('pace-unread').getByTestId('error-state')).toContainText(SAID);
  await expect(page.getByTestId('pace-edit')).toHaveCount(0);
  await expect(page.getByTestId('pace-unknown')).toHaveCount(0);                  // «άγνωστο – βάλτε εκτίμηση» would invite typing one: unknown is not «none yet»
  expect(await valueOf(page, `harvest_plan:${DEMO_FARM_ID}`)).toEqual(plans);
  await refuseReadKey(page, undefined);
  await page.getByTestId('pace-unread').getByRole('button', { name: 'Δοκιμή ξανά' }).click();
  await expect(page.getByTestId('pace-edit')).toBeVisible();
  await leave(page, errors);
});

test('«Πελάτες»: an unread customer list is not «no customers»; no «add» (it would write the one new customer over the whole list); the retry shows the list', async ({ page }) => {
  const errors = await demo(page);
  const list = [{ id: 'c1', name: 'Μαρία Παπά', phone: '', note: '' }, { id: 'c2', name: 'Νίκος Δοκιμής', phone: '', note: '' }];
  await seed(page, `customers:${DEMO_FARM_ID}`, list);
  await leaveMore(page);
  await refuseReadKey(page, `customers:${DEMO_FARM_ID}`);
  await openCustomers(page);
  await expect(page.getByTestId('customers-unread').getByTestId('error-state')).toContainText(SAID);
  await expect(page.getByTestId('customer-add')).toHaveCount(0);
  await expect(page.getByTestId('customers-none')).toHaveCount(0);
  expect(await valueOf(page, `customers:${DEMO_FARM_ID}`)).toEqual(list);
  await refuseReadKey(page, undefined);
  await page.getByTestId('customers-unread').getByRole('button', { name: 'Δοκιμή ξανά' }).click();
  await expect(page.getByTestId('customer')).toHaveCount(2);
  await expect(page.getByTestId('customer-add')).toBeVisible();
  await leave(page, errors);
});
