import { expect, test, type Page } from '@playwright/test';
import { DEMO_FARM_ID } from '../../src/config';
import { iphone } from './helpers/iphone';
import { setup } from './helpers/farm';
import { REFUSE_READ_KEY, refuseReadKey, rowsOf } from './helpers/refuse-write';
import { holdSettings, releaseSettings } from './helpers/hold-settings';

// hata-149 part 4. (1) A read that SUCCEEDED is never turned into «failed» by the 5 s timer. (2) Four more places that drew «none» or nothing for a stored value they had not read: the fertiliser plan, the recurring jobs, the ΚΑΕΚ,
// the season target and the worker's card. Each refuses ONLY that one key's read from the TEST side (the app has no hook), says so with the existing «Κάτι πήγε στραβά» band, and a retry after the refusal shows what was stored. A resilience test is never retried.
test.describe.configure({ retries: 0 });
test.use({ viewport: { width: 375, height: 812 }, serviceWorkers: 'block' });

const SAID = 'Κάτι πήγε στραβά. Δοκιμάστε ξανά.';
const RETRY = 'Δοκιμή ξανά';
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
async function leave(page: Page, errors: string[]): Promise<void> { await page.goto('about:blank'); expect(errors).toEqual([]); }
const openPlanting = async (page: Page) => {
  await page.locator('nav.tabs [data-tab="crops"]').click();
  await page.getByTestId('crop-open').filter({ hasText: 'Σπανάκι' }).click();
  await page.getByTestId('detail-planting').first().click();
};

// ── (1) the 5 s cap never touches a read that already succeeded ───────────────────────────────────────────────────────────────────────────────────────────────────────────

test('a read that succeeded stays «loaded» when 6 s pass: the form and Save are still there, no failure band', async ({ page }) => {
  await page.clock.install();
  const errors = await iphone(page);
  await page.locator('nav.tabs [data-tab="more"]').click();
  await page.getByTestId('open-info').click();
  await expect(page.getByLabel('Ονοματεπώνυμο')).toBeVisible();                   // control: the read has finished, the form is drawn
  await expect(page.getByRole('button', { name: 'Αποθήκευση' })).toBeVisible();
  await page.clock.fastForward(6000);                                             // far past the 5 s cap
  await page.waitForTimeout(100);
  expect(await page.getByTestId('error-state').count()).toBe(0);
  expect(await page.getByTestId('controller-unread').count()).toBe(0);
  await expect(page.getByLabel('Ονοματεπώνυμο')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Αποθήκευση' })).toBeVisible();
  await leave(page, errors);
});

// The older read of a retried pair may only finish AFTER the newer one if the database answers out of order; it does not (the held reads queue in the order they were made), so `useRead`'s signature is not changed (see docs/DECISIONS.md).
// This pins what a person can actually meet: hold, retry while still held, release; the form shows the stored value, and what is typed afterwards stays (nothing late sets the screen's state back).
test('retry while the first read is still held: after the release the form shows the stored value and a typed value is not overwritten by the older read', async ({ page }) => {
  await page.clock.install();
  const errors = await start(page);
  await page.locator('nav.tabs [data-tab="more"]').click();
  await seed(page, 'controller', { name: 'Γιώργος Δοκιμαστικός', address: 'Οδός Δοκιμής 1, Μέγαρα', phone: '2100000000' });
  await holdSettings(page);
  await page.getByTestId('open-info').click();
  await page.clock.fastForward(5100);                                             // the cap: the band and «Δοκιμή ξανά», the first read still held
  await expect(page.getByTestId('controller-unread').getByTestId('error-state')).toContainText(SAID);
  await page.getByTestId('controller-unread').getByRole('button', { name: RETRY }).click();   // the second read is queued behind the first
  expect(await page.getByLabel('Ονοματεπώνυμο').count()).toBe(0);                // still nothing to type into
  await releaseSettings(page);
  await expect(page.getByLabel('Ονοματεπώνυμο')).toHaveValue('Γιώργος Δοκιμαστικός');
  await page.getByLabel('Ονοματεπώνυμο').fill('Νέο Όνομα');
  await page.waitForTimeout(300);                                                 // a late `set` from the older read would land here
  await expect(page.getByLabel('Ονοματεπώνυμο')).toHaveValue('Νέο Όνομα');
  await leave(page, errors);
});

// ── (2) «none» is not drawn for a stored value that was not read ──────────────────────────────────────────────────────────────────────────────────────────────────────

test('«Πρόγραμμα λίπανσης»: an unread plan is not «no plan»; the band instead; the retry shows the stored line', async ({ page }) => {
  const errors = await demo(page);
  await openPlanting(page);
  const card = page.getByTestId('fert-plan').first();
  await expect(card.getByTestId('fert-none')).toBeVisible();                      // control: nothing stored yet → «none» is true
  await card.getByTestId('fert-add').click();
  await card.getByTestId('fert-day').fill('20'); await card.getByTestId('fert-text').fill('Ουρία 20 kg/στρ.');
  await card.getByTestId('fert-save').click();
  await expect(card.getByTestId('fert-item')).toHaveCount(1);
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('fert-plan')).toHaveCount(0);
  await refuseReadKey(page, `fert_plan:${DEMO_FARM_ID}`);
  await page.getByTestId('detail-planting').first().click();
  const again = page.getByTestId('fert-plan').first();
  await expect(again.getByTestId('fert-unread').getByTestId('error-state')).toContainText(SAID);
  expect(await again.getByTestId('fert-none').count()).toBe(0);                   // «no plan» would be a claim about a plan nobody has read
  expect(await again.getByTestId('fert-item').count()).toBe(0);
  await refuseReadKey(page, undefined);
  await again.getByTestId('fert-unread').getByRole('button', { name: RETRY }).click();
  await expect(again.getByTestId('fert-item')).toHaveCount(1);
  expect(await again.getByTestId('fert-unread').count()).toBe(0);
  await leave(page, errors);
});

test('«Επαναλαμβανόμενες»: an unread list is not «no repeating jobs»; the band instead; the retry shows the two stored rules', async ({ page }) => {
  const errors = await demo(page);
  await refuseReadKey(page, `recurring:${DEMO_FARM_ID}`);
  await page.getByTestId('tasks-counts').evaluate((el) => (el as HTMLElement).click());
  const box = page.getByTestId('recurring');
  await expect(box.getByTestId('rec-unread').getByTestId('error-state')).toContainText(SAID);
  expect(await box.getByTestId('rec-none').count()).toBe(0);
  expect(await box.getByTestId('rec-rule').count()).toBe(0);
  await refuseReadKey(page, undefined);
  await box.getByTestId('rec-unread').getByRole('button', { name: RETRY }).click();
  await expect(box.getByTestId('rec-rule')).toHaveCount(2);                       // control: what the Demo stored
  expect(await box.getByTestId('rec-unread').count()).toBe(0);
  await leave(page, errors);
});

test('«ΚΑΕΚ»: an unread number is not «no number»; no edit; the band instead; the retry shows the stored number', async ({ page }) => {
  const errors = await start(page);
  await setup(page, true);
  await page.locator('nav.tabs [data-tab="parcels"]').click();
  await page.getByTestId('parcel-open').first().click();
  const card = page.getByTestId('kaek-card');
  await expect(card.getByTestId('kaek-none')).toBeVisible();                      // control: nothing stored yet → «none» is true
  await card.getByTestId('kaek-edit').click();
  await card.getByTestId('kaek-input').fill('111111111111');
  await card.getByTestId('kaek-save').click();
  await expect(card.getByTestId('kaek-value')).toHaveText('111111111111');
  const farm = String((await rowsOf<{ farm_id: string }>(page, 'parcels'))[0]!.farm_id);
  await page.locator('nav.tabs [data-tab="today"]').click();                      // the parcel page is left; the card is drawn afresh when it is opened again
  await expect(page.getByTestId('kaek-card')).toHaveCount(0);
  await refuseReadKey(page, `kaek:${farm}`);
  await page.locator('nav.tabs [data-tab="parcels"]').click();
  await page.getByTestId('parcel-open').first().click();
  const again = page.getByTestId('kaek-card');
  await expect(again.getByTestId('kaek-unread').getByTestId('error-state')).toContainText(SAID);
  expect(await again.getByTestId('kaek-none').count()).toBe(0);
  expect(await again.getByTestId('kaek-edit').count()).toBe(0);
  await refuseReadKey(page, undefined);
  await again.getByTestId('kaek-unread').getByRole('button', { name: RETRY }).click();
  await expect(again.getByTestId('kaek-value')).toHaveText('111111111111');
  await leave(page, errors);
});

test('the season target on the crop sheet: a refused read says so (no unseen rejection, no blank block); the retry shows the target', async ({ page }) => {
  const errors = await demo(page);
  const cropId = String((await rowsOf<{ crop_id: string }>(page, 'plantings'))[0]!.crop_id);
  await seed(page, `season_target:${DEMO_FARM_ID}:${cropId}`, { crates: '100', since: '2026-11-01' });
  await refuseReadKey(page, `season_target:${DEMO_FARM_ID}:${cropId}`);
  await page.evaluate((id) => { location.hash = `#/demo/today/sheet/crop/${id}`; }, cropId);
  await page.reload();
  const block = page.getByTestId('sheet-crop').getByTestId('target-block');
  await expect(block.getByTestId('target-unread').getByTestId('error-state')).toContainText(SAID);
  expect(await block.getByTestId('target-edit').count()).toBe(0);                 // «set a target» would offer to replace the stored one
  await refuseReadKey(page, undefined);
  await block.getByTestId('target-unread').getByRole('button', { name: RETRY }).click();
  await expect(block).toContainText('100 κλούβες από');
  await expect(block.getByTestId('target-edit')).toBeVisible();
  await leave(page, errors);
});

test('«Εργάτες» card: a refused read of the card says so (no unseen rejection, no empty fields); the retry shows the stored surname and phone', async ({ page }) => {
  const errors = await start(page);
  await page.locator('nav.tabs [data-tab="more"]').click();
  await page.getByTestId('open-workers').click();
  await page.getByTestId('worker-name').fill('Γιώργος');
  await page.getByTestId('worker-add').click();
  const farm = String((await rowsOf<{ id: string; farm_id: string }>(page, 'workers'))[0]!.farm_id);
  const id = String((await rowsOf<{ id: string }>(page, 'workers'))[0]!.id);
  await page.getByTestId('worker-open').first().click();
  await page.getByTestId('wcard-surname').fill('Παπαδόπουλος'); await page.getByTestId('wcard-phone').fill('6911111111');
  await page.getByTestId('wcard-save').click();
  await expect(page.getByTestId('wcard-saved')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('worker-card')).toHaveCount(0);
  await refuseReadKey(page, `worker_card:${farm}:${id}`);
  await page.getByTestId('worker-open').first().click();
  const sheet = page.getByTestId('worker-card');
  await expect(sheet.getByTestId('wcard-unread').getByTestId('error-state')).toContainText(SAID);
  expect(await sheet.getByTestId('wcard-surname').count()).toBe(0);               // empty fields + Save would overwrite the stored surname and phone
  expect(await sheet.getByTestId('wcard-save').count()).toBe(0);
  await refuseReadKey(page, undefined);
  await sheet.getByTestId('wcard-unread').getByRole('button', { name: RETRY }).click();
  await expect(sheet.getByTestId('wcard-surname')).toHaveValue('Παπαδόπουλος');
  await expect(sheet.getByTestId('wcard-phone')).toHaveValue('6911111111');
  await leave(page, errors);
});
