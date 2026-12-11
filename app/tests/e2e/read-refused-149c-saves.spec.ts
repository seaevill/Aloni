import { expect, test, type Page } from '@playwright/test';
import { DEMO_FARM_ID } from '../../src/config';
import { iphone } from './helpers/iphone';
import { openCustomers, openOrders, openSettings } from './helpers/tabs';
import { REFUSE_READ_KEY, refuseReadKey, rowsOf } from './helpers/refuse-write';
import { holdSettings, releaseSettings } from './helpers/hold-settings';

// hata-149 part 3. Part 2 stopped the screens from saving over a value they could not read; these tests pin the OTHER half: when the read DID succeed, a save keeps every entry it did not touch (a whole-map save that
// wrote only the edited key survived every earlier spec), the register's print copy waits for the read like the rest of the screen, and the Customers list does not offer «add» while its read is still pending.
// The refusal and the wait are made from the TEST side only (the app has no hook). A resilience test is never retried.
test.describe.configure({ retries: 0 });
test.use({ viewport: { width: 375, height: 812 }, serviceWorkers: 'block' });

const SAID = 'Κάτι πήγε στραβά. Δοκιμάστε ξανά.';
const UNSET = '[δεν έχει οριστεί]';
const valueOf = async <T,>(page: Page, key: string): Promise<T | undefined> => (await rowsOf<{ key: string; value: T }>(page, 'settings')).find((r) => r.key === key)?.value;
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
const customers = [{ id: 'c1', name: 'Μαρία Παπά', phone: '', note: '' }, { id: 'c2', name: 'Νίκος Δοκιμής', phone: '', note: '' }];

// ── a loaded save keeps the other entries ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────

test('«Ρυθμός συγκομιδής»: saving one crop\'s estimate keeps the estimates of the other crops (the map is saved whole)', async ({ page }) => {
  const errors = await demo(page);
  const plans = { 'crop-a': { crates: '12', end: '2026-12-11' }, 'crop-b': { crates: '30', end: '2026-12-20' } };
  await seed(page, `harvest_plan:${DEMO_FARM_ID}`, plans);
  await page.locator('nav.tabs [data-tab="crops"]').click();
  await page.getByTestId('crop-open').filter({ hasText: 'Σπανάκι' }).click();
  await page.getByTestId('crop-history').locator('summary').click();
  await page.getByTestId('pace-edit').click();                                    // no refusal: the read succeeded
  await page.getByTestId('pace-crates').fill('20'); await page.getByTestId('pace-end').fill('2026-12-15');
  await page.getByTestId('pace-save').click();
  await expect(page.getByTestId('pace-left')).toBeVisible();                      // written, then shown
  const stored = (await valueOf<Record<string, { crates: string; end: string }>>(page, `harvest_plan:${DEMO_FARM_ID}`)) ?? {};
  expect(stored['crop-a']).toEqual(plans['crop-a']);
  expect(stored['crop-b']).toEqual(plans['crop-b']);
  expect(Object.keys(stored)).toHaveLength(3);                                    // the two it did not touch, and the one it did
  const edited = Object.entries(stored).find(([k]) => k !== 'crop-a' && k !== 'crop-b');
  expect(edited?.[1]).toEqual({ crates: '20', end: '2026-12-15' });
  await leave(page, errors);
});

test('«Νερό αυτή την εβδομάδα»: saving one crop\'s Kc keeps the Kc of the other crops (the map is saved whole)', async ({ page }) => {
  const errors = await demo(page);
  const kcs = { 'crop-a': '0,7', 'crop-b': '0,9' };
  await seed(page, `kc:${DEMO_FARM_ID}`, kcs);
  await page.locator('nav.tabs [data-tab="parcels"]').click();
  await page.getByTestId('parcel-open').first().click();
  const card = page.getByTestId('water-card');
  await card.locator('summary').click();
  await card.getByTestId('water-kc-edit').first().click();                        // no refusal: the read succeeded
  await card.getByTestId('water-kc').fill('0,8');
  await card.getByTestId('water-kc-save').click();
  await expect(card.getByTestId('water-kc')).toHaveCount(0);                      // written, then the form closes
  const stored = (await valueOf<Record<string, string>>(page, `kc:${DEMO_FARM_ID}`)) ?? {};
  expect(stored['crop-a']).toBe('0,7');
  expect(stored['crop-b']).toBe('0,9');
  expect(Object.keys(stored)).toHaveLength(3);
  expect(Object.entries(stored).find(([k]) => k !== 'crop-a' && k !== 'crop-b')?.[1]).toBe('0,8');
  await leave(page, errors);
});

test('«Πελάτες»: adding a third customer keeps the two stored ones (the list is saved whole)', async ({ page }) => {
  const errors = await demo(page);
  await seed(page, `customers:${DEMO_FARM_ID}`, customers);
  await openCustomers(page);                                                      // no refusal: the read succeeded
  await expect(page.getByTestId('customer')).toHaveCount(2);
  await page.getByTestId('customer-add').click();
  await page.getByTestId('customer-name').fill('Ελένη Τρίτη');
  await page.getByTestId('customer-save').click();
  await expect(page.getByTestId('customer')).toHaveCount(3);
  const stored = (await valueOf<typeof customers>(page, `customers:${DEMO_FARM_ID}`)) ?? [];
  expect(stored.map((c) => c.name)).toEqual(['Μαρία Παπά', 'Νίκος Δοκιμής', 'Ελένη Τρίτη']);
  expect(stored.slice(0, 2)).toEqual(customers);
  await leave(page, errors);
});

// ── the register's print copy waits for the read ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────

test('«Αρχείο ψεκασμών»: while the tax number is unread the print copy is not drawn (it would print an empty holder); after the retry it carries the holder and the number', async ({ page }) => {
  const errors = await start(page);
  await openSettings(page);
  await seed(page, 'controller', { name: 'Γιώργος Δοκιμαστικός', address: 'Οδός Δοκιμής 1, Μέγαρα', phone: '2100000000' });
  await seed(page, 'business', { farm_name: 'Κτήμα Δοκιμής', vat_id: '123456789' });
  await page.reload();
  await page.locator('nav.tabs [data-tab="more"]').click();
  await refuseReadKey(page, 'business');
  await page.getByTestId('open-register').click();
  await expect(page.getByTestId('register-vat-unread').getByTestId('error-state')).toContainText(SAID);
  expect(await page.getByTestId('register-print-page').count()).toBe(0);          // read now, not retried: the print copy is not in the page at all
  expect(await page.locator('main').textContent()).not.toContain(UNSET);
  await refuseReadKey(page, undefined);
  await page.getByTestId('register-vat-unread').getByRole('button', { name: 'Δοκιμή ξανά' }).click();
  const holder = page.getByTestId('register-print-page').locator('p').filter({ hasText: 'Εκμετάλλευση' });
  await expect(holder).toContainText('Γιώργος Δοκιμαστικός');
  await expect(holder).toContainText('123456789');
  await leave(page, errors);
});

// ── the Customers list while its read is pending, and a read that never ends ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────

test('«Πελάτες»: while the list is still being read there is no «add» and no «no customers»; when the read finishes the list and the button appear', async ({ page }) => {
  const errors = await demo(page);
  await seed(page, `customers:${DEMO_FARM_ID}`, customers);
  await openOrders(page, 'dispatch');
  await expect(page.getByTestId('open-customers')).toBeVisible();
  await holdSettings(page);                                                       // from here every read of `settings` waits
  await page.getByTestId('open-customers').click();
  await expect(page.getByTestId('customers')).toBeVisible();
  await page.waitForTimeout(600);                                                 // far longer than a read takes: it is held, not slow
  expect(await page.getByTestId('customer-add').count()).toBe(0);
  expect(await page.getByTestId('customers-none').count()).toBe(0);
  expect(await page.getByTestId('customer').count()).toBe(0);
  expect(await page.getByTestId('error-state').count()).toBe(0);                  // 0,6 s is not «never»: the failure band waits for the cap (next test)
  await releaseSettings(page);
  await expect(page.getByTestId('customer-add')).toBeVisible();
  await expect(page.getByTestId('customer')).toHaveCount(2);
  await leave(page, errors);
});

test('a read that never ends: after the cap the screen says so (the failure band and «Δοκιμή ξανά»), still no «add»; a read that ends late clears the band and shows the list', async ({ page }) => {
  const errors = await demo(page);
  await seed(page, `customers:${DEMO_FARM_ID}`, customers);
  await openOrders(page, 'dispatch');
  await expect(page.getByTestId('open-customers')).toBeVisible();
  await holdSettings(page);
  await page.getByTestId('open-customers').click();
  await expect(page.getByTestId('customers-unread').getByTestId('error-state')).toContainText(SAID);   // without the cap: nothing, for ever
  expect(await page.getByTestId('customer-add').count()).toBe(0);                 // «unread» is never «no customers»: no «add» (it would write over the stored list)
  expect(await page.getByTestId('customers-none').count()).toBe(0);
  await releaseSettings(page);                                                    // the read ends, late
  await expect(page.getByTestId('customer-add')).toBeVisible();
  await expect(page.getByTestId('customer')).toHaveCount(2);
  expect(await page.getByTestId('customers-unread').count()).toBe(0);
  await leave(page, errors);
});
