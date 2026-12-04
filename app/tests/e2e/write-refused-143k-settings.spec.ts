import { expect, test, type Page } from '@playwright/test';
import { iphone } from './helpers/iphone';
import { setup } from './helpers/farm';
import { goTab, openSettings } from './helpers/tabs';
import { REFUSE_WRITE, refuseWrite, rowsOf } from './helpers/refuse-write';

// hata-143k (part 3): the SETTINGS-type cards. A refused write on «Σύνδεση λογαριασμού», the season target, ΚΑΕΚ, the fertiliser plan and «Λίπανση / Άρδευση» used to vanish (an unhandled rejection, or — for the two forms that
// wrapped the write in try/catch — «enter a whole number of days» for a storage refusal). Now the card says «Κάτι πήγε στραβά. Δοκιμάστε ξανά.», keeps what was typed / shown, writes nothing; the next tap saves exactly once.
// The refusal comes from the test side only (no app hook): ONLY puts/adds into the one store (and the one settings key prefix) are refused; reads stay open. A resilience test is never retried.
test.describe.configure({ retries: 0 });
test.use({ viewport: { width: 375, height: 812 }, serviceWorkers: 'block' });

const SAID = 'Κάτι πήγε στραβά. Δοκιμάστε ξανά.';
async function leave(page: Page, errors: string[]): Promise<void> { await page.goto('about:blank'); expect(errors).toEqual([]); }
const setting = async <T,>(page: Page, prefix: string): Promise<T | undefined> => (await rowsOf<{ key: string; value: T }>(page, 'settings')).find((r) => r.key.startsWith(prefix))?.value;
const listLen = async (page: Page, prefix: string): Promise<number> => ((await setting<unknown[]>(page, prefix)) ?? []).length;
// «Clear» is a DELETE, which the shared helper does not refuse (puts/adds only): this spec's own init script refuses deletes on `settings` while sessionStorage `__refuseDelete` is set.
const REFUSE_DELETE = `(() => { const d = IDBObjectStore.prototype.delete; IDBObjectStore.prototype.delete = function () { if (this.name === 'settings' && sessionStorage.getItem('__refuseDelete') === '1') throw new DOMException('delete refused by the test', 'UnknownError'); return d.apply(this, arguments); }; })();`;
const refuseDelete = (page: Page, on: boolean) => page.evaluate((v) => (v ? sessionStorage.setItem('__refuseDelete', '1') : sessionStorage.removeItem('__refuseDelete')), on);
const refuseKey = (page: Page, keyPrefix: string) => refuseWrite(page, { store: 'settings', keyPrefix });

test('«Σύνδεση λογαριασμού»: a refused farm name / migration / advisor confirmation says so and stays «missing»; the next tap saves', async ({ page }) => {
  await page.addInitScript(REFUSE_WRITE);
  const errors = await iphone(page);
  await openSettings(page);
  await page.getByTestId('dev-section').locator('summary').click();
  const owner = page.getByTestId('readiness'); const dev = page.getByTestId('readiness-dev');
  await expect(owner.getByTestId('ready-farm_name')).toHaveAttribute('data-ok', 'no');
  await refuseKey(page, 'business');
  await owner.getByTestId('ready-farm-input').fill('Κτήμα Δοκιμής');
  await owner.getByTestId('ready-farm-set').click();
  await expect(owner.getByTestId('save-failed')).toHaveText(SAID);
  await expect(owner.getByTestId('ready-farm_name')).toHaveAttribute('data-ok', 'no');
  await expect(owner.getByTestId('ready-farm-input')).toHaveValue('Κτήμα Δοκιμής');
  expect(await setting(page, 'business')).toBeUndefined();
  await refuseWrite(page, undefined);
  await owner.getByTestId('ready-farm-set').click();
  await expect(owner.getByTestId('ready-farm_name')).toHaveAttribute('data-ok', 'yes');
  await expect(owner.getByTestId('save-failed')).toHaveCount(0);

  for (const k of ['migration', 'advisor'] as const) {
    await refuseKey(page, 'readiness');
    await dev.getByTestId(`ready-${k}-confirm`).click();
    await expect(dev.getByTestId('save-failed')).toHaveText(SAID);
    await expect(dev.getByTestId(`ready-${k}`)).toHaveAttribute('data-ok', 'no');
    await refuseWrite(page, undefined);
    await dev.getByTestId(`ready-${k}-confirm`).click();
    await expect(dev.getByTestId(`ready-${k}`)).toHaveAttribute('data-ok', 'yes');
    await expect(dev.getByTestId('save-failed')).toHaveCount(0);
  }
  await leave(page, errors);
});

async function openCrop(page: Page): Promise<void> {
  const crops = await rowsOf<{ id: string; slug: string }>(page, 'crops');
  await page.goto('about:blank');
  await page.goto(`/#/own/today/sheet/crop/${crops.find((c) => c.slug === 'spinach')!.id}`);
  await expect(page.getByTestId('sheet-crop')).toBeVisible();
}

test('season target: a refused save and a refused «clear» say so, the form / target stay; the next tap works once', async ({ page }) => {
  await page.addInitScript(REFUSE_WRITE); await page.addInitScript(REFUSE_DELETE);
  const errors = await iphone(page);
  await setup(page, true);
  await openCrop(page);
  const block = page.getByTestId('target-block');
  await block.getByTestId('target-edit').click();
  await block.getByTestId('target-crates').fill('120'); await block.getByTestId('target-since').fill('2026-11-01');
  await refuseKey(page, 'season_target:');
  await block.getByTestId('target-save').click();
  await expect(block.getByTestId('save-failed')).toHaveText(SAID);
  await expect(block.getByTestId('target-form')).toBeVisible();
  await expect(block.getByTestId('target-crates')).toHaveValue('120');
  expect(await setting(page, 'season_target:')).toBeUndefined();
  await refuseWrite(page, undefined);
  await block.getByTestId('target-save').click();
  await expect(block).toContainText('120 κλούβες από');
  await expect(block.getByTestId('save-failed')).toHaveCount(0);
  await refuseDelete(page, true);
  await block.getByTestId('target-clear').click();
  await expect(block.getByTestId('save-failed')).toHaveText(SAID);
  await expect(block).toContainText('120 κλούβες από');
  expect(await setting(page, 'season_target:')).toBeDefined();
  await refuseDelete(page, false);
  await block.getByTestId('target-clear').click();
  await expect(block).not.toContainText('120 κλούβες από');
  await expect(block.getByTestId('save-failed')).toHaveCount(0);
  await leave(page, errors);
});

test('season target, first time on the server: a refused move-up keeps showing the phone copy (no unhandled rejection); the next open moves it once', async ({ page }) => {
  await page.addInitScript(REFUSE_WRITE);
  const errors = await iphone(page);
  await setup(page, true);
  await openCrop(page);
  const block = page.getByTestId('target-block');
  await block.getByTestId('target-edit').click();
  await block.getByTestId('target-crates').fill('77'); await block.getByTestId('target-since').fill('2026-10-15');
  await block.getByTestId('target-save').click();
  await expect(block).toContainText('77 κλούβες από');
  await page.evaluate(() => new Promise<void>((ok) => { const r = indexedDB.open('aloni'); r.onsuccess = () => { const tx = r.result.transaction('settings', 'readwrite'); tx.objectStore('settings').put({ key: 'readiness', value: { migration: '0041' } }); tx.oncomplete = () => ok(); }; }));
  await refuseWrite(page, { store: 'crop_targets' });
  await page.reload();
  await expect(page.getByTestId('target-block')).toContainText('77 κλούβες από');       // not «no target set»: the phone copy is still the truth
  expect(await rowsOf(page, 'crop_targets')).toHaveLength(0);
  await refuseWrite(page, undefined);
  await page.reload();
  await expect.poll(async () => (await rowsOf<{ target_crates: unknown }>(page, 'crop_targets')).map((r) => r.target_crates)).toEqual([77]);
  await expect(page.getByTestId('target-block')).toContainText('77 κλούβες από');
  await leave(page, errors);
});

test('ΚΑΕΚ: a refused save and a refused remove say so, the form and the number stay; the next tap works', async ({ page }) => {
  await page.addInitScript(REFUSE_WRITE);
  const errors = await iphone(page);
  await setup(page, true);
  await goTab(page, 'parcels');
  await page.getByTestId('parcel-open').first().click();
  const card = page.getByTestId('kaek-card');
  await card.getByTestId('kaek-edit').click();
  await card.getByTestId('kaek-input').fill('111111111111');
  await refuseKey(page, 'kaek:');
  await card.getByTestId('kaek-save').click();
  await expect(card.getByTestId('save-failed')).toHaveText(SAID);
  await expect(card.getByTestId('kaek-form')).toBeVisible();
  await expect(card.getByTestId('kaek-none')).toBeVisible();
  expect(await setting(page, 'kaek:')).toBeUndefined();
  await refuseWrite(page, undefined);
  await card.getByTestId('kaek-save').click();
  await expect(card.getByTestId('kaek-value')).toHaveText('111111111111');
  await expect(card.getByTestId('save-failed')).toHaveCount(0);
  await card.getByTestId('kaek-edit').click();
  await refuseKey(page, 'kaek:');
  await card.getByTestId('kaek-remove').click();
  await expect(card.getByTestId('save-failed')).toHaveText(SAID);
  await expect(card.getByTestId('kaek-value')).toHaveText('111111111111');
  await refuseWrite(page, undefined);
  await card.getByTestId('kaek-remove').click();
  await expect(card.getByTestId('kaek-none')).toBeVisible();
  await expect(card.getByTestId('save-failed')).toHaveCount(0);
  await leave(page, errors);
});

test('fertiliser plan: a refused save says «something went wrong» (not «enter a whole number»), a refused remove keeps the line; the next tap works once', async ({ page }) => {
  await page.addInitScript(REFUSE_WRITE);
  const errors = await iphone(page);
  await setup(page, false);
  await goTab(page, 'crops');
  await page.getByTestId('crop-open').first().click();
  await page.getByTestId('detail-planting').click();
  const card = page.getByTestId('fert-plan').first();
  await card.getByTestId('fert-add').click();
  await card.getByTestId('fert-day').fill('20'); await card.getByTestId('fert-text').fill('Ουρία 20 kg/στρ.');
  await refuseKey(page, 'fert_plan:');
  await card.getByTestId('fert-save').click();
  await expect(card.getByTestId('save-failed')).toHaveText(SAID);
  await expect(card.getByTestId('fert-error')).toHaveCount(0);
  await expect(card.getByTestId('fert-form')).toBeVisible();
  expect(await setting(page, 'fert_plan:')).toBeUndefined();
  await refuseWrite(page, undefined);
  await card.getByTestId('fert-save').click();
  await expect(card.getByTestId('fert-item')).toHaveCount(1);
  await expect(card.getByTestId('save-failed')).toHaveCount(0);
  await refuseKey(page, 'fert_plan:');
  await card.getByTestId('fert-remove').click();
  await expect(card.getByTestId('save-failed')).toHaveText(SAID);
  await expect(card.getByTestId('fert-item')).toHaveCount(1);
  await refuseWrite(page, undefined);
  await card.getByTestId('fert-remove').click();
  await expect(card.getByTestId('fert-item')).toHaveCount(0);
  await expect(card.getByTestId('save-failed')).toHaveCount(0);
  await leave(page, errors);
});

test('«Λίπανση / Άρδευση»: a refused save says «something went wrong» (not the field hint), a refused remove keeps the record; the next tap works once', async ({ page }) => {
  await page.addInitScript(REFUSE_WRITE);
  const errors = await iphone(page);
  await setup(page, true);
  await goTab(page, 'parcels');
  await page.getByTestId('parcel-open').first().click();
  const card = page.getByTestId('fieldwork');
  await card.getByTestId('work-add-fertilise').click();
  await card.getByTestId('work-nform').fill('ουρία'); await card.getByTestId('work-nkg').fill('4,5');
  await refuseKey(page, 'field_work:');
  await card.getByTestId('work-save').click();
  await expect(card.getByTestId('save-failed')).toHaveText(SAID);
  await expect(card.getByTestId('work-error')).toHaveCount(0);
  await expect(card.getByTestId('work-form')).toBeVisible();
  expect(await listLen(page, 'field_work:')).toBe(0);
  await refuseWrite(page, undefined);
  await card.getByTestId('work-save').click();
  await expect(card.getByTestId('work-item')).toHaveCount(1);
  await expect(card.getByTestId('save-failed')).toHaveCount(0);
  await refuseKey(page, 'field_work:');
  await card.getByTestId('work-remove').click();
  await expect(card.getByTestId('save-failed')).toHaveText(SAID);
  await expect(card.getByTestId('work-item')).toHaveCount(1);
  expect(await listLen(page, 'field_work:')).toBe(1);
  await refuseWrite(page, undefined);
  await card.getByTestId('work-remove').click();
  await expect(card.getByTestId('work-item')).toHaveCount(0);
  await expect(card.getByTestId('save-failed')).toHaveCount(0);
  await leave(page, errors);
});

// #1120 bekçi SHOULD: «clear the old saved line BEFORE a save». A save that worked, then THE SAME save (nothing edited) refused: the old «Αποθηκεύτηκε.» must be gone while «Κάτι πήγε στραβά» is up.
test('Info: save OK, then the same save refused (nothing edited): «something went wrong» and no stale «Αποθηκεύτηκε.»', async ({ page }) => {
  await page.addInitScript(REFUSE_WRITE);
  const errors = await iphone(page);
  await page.getByTestId('empty-state').locator('button').nth(1).click();
  await expect(page.getByTestId('today-counts')).toBeVisible();
  await page.locator('nav.tabs [data-tab="more"]').click();
  await page.getByTestId('open-info').click();
  await page.getByLabel('Ονοματεπώνυμο').fill('Γιώργος Δοκιμαστικός');
  await page.getByRole('button', { name: 'Αποθήκευση' }).click();
  await expect(page.getByText('Αποθηκεύτηκε.')).toBeVisible();
  await refuseWrite(page, { store: 'settings', keyPrefix: 'controller' });
  await page.getByRole('button', { name: 'Αποθήκευση' }).click();
  await expect(page.getByTestId('save-failed')).toHaveText(SAID);
  await expect(page.getByText('Αποθηκεύτηκε.')).toHaveCount(0);
  await leave(page, errors);
});

test('Ρυθμίσεις: save OK, then the same save refused (nothing edited): «something went wrong» and no stale «Αποθηκεύτηκε.»', async ({ page }) => {
  await page.addInitScript(REFUSE_WRITE);
  const errors = await iphone(page);
  await page.getByTestId('empty-state').locator('button').nth(1).click();
  await expect(page.getByTestId('today-counts')).toBeVisible();
  await openSettings(page);
  await page.getByTestId('soon-days').fill('30');
  await page.getByRole('button', { name: 'Αποθήκευση' }).last().click();
  await expect(page.getByTestId('settings-saved')).toBeVisible();
  await refuseWrite(page, { store: 'settings', keyPrefix: 'soon_days' });
  await page.getByRole('button', { name: 'Αποθήκευση' }).last().click();
  await expect(page.getByTestId('save-failed')).toHaveText(SAID);
  await expect(page.getByTestId('settings-saved')).toHaveCount(0);
  await leave(page, errors);
});

// The register «needs completing» boxes share ONE `failed` flag across their rows: Alpha's refusal used to show under Beta as soon as Beta's field was opened (both lists, per record and grouped by cause).
test('register «needs completing»: one row\'s refused save is shown only under THAT row, not under the next row opened', async ({ page }) => {
  await page.addInitScript(REFUSE_WRITE);
  const errors = await iphone(page);
  await setup(page, true);
  await page.locator('nav.tabs [data-tab="today"]').click();
  await expect(page.getByTestId('today-counts')).toBeVisible();
  await page.evaluate(() => new Promise<void>((ok, bad) => {
    const o = indexedDB.open('aloni'); o.onerror = () => bad(new Error('open'));
    o.onsuccess = () => {
      const tx = o.result.transaction(['plantings', 'products', 'job_spray', 'job_plantings'], 'readwrite');
      const pl = tx.objectStore('plantings').getAll();
      tx.oncomplete = () => ok();
      pl.onsuccess = () => {
        const p = (pl.result as Array<{ id: string; farm_id: string }>)[0]!;
        for (const [n, name] of [['1', 'Alpha'], ['2', 'Beta']] as const) {
          tx.objectStore('products').put({ id: `h143k-p${n}`, farm_id: p.farm_id, name, type: 'fungicide', unit: 'kg' });
          tx.objectStore('job_plantings').put({ id: `h143k-l${n}`, farm_id: p.farm_id, job_id: `h143k-j${n}`, planting_id: p.id, area_str_treated: '0.25' });
          tx.objectStore('job_spray').put({ id: `h143k-s${n}`, farm_id: p.farm_id, job_id: `h143k-j${n}`, product_id: `h143k-p${n}`, sprayed_at: `2026-11-1${n}T08:00:00Z`, started_at: `2026-11-1${n}T07:00:00Z`, bbch: '14', dose_str: '0.025', dose_unit: 'ml/str' });
        }
      };
    };
  }));
  await page.reload();
  await goTab(page, 'more'); await page.getByTestId('open-register').click();
  const rec = (name: string) => page.getByTestId('register-fillin-rec').filter({ hasText: name }).locator('[data-code="missing_authorisation_number"]');
  await rec('Alpha').getByTestId('register-fill-go').click();
  await page.getByTestId('register-fill-reg').fill('101/45');
  await refuseWrite(page, { store: 'products' });
  await page.getByTestId('register-fill-reg-save').click();
  await expect(rec('Alpha').getByTestId('save-failed')).toHaveText(SAID);
  await rec('Beta').getByTestId('register-fill-go').click();
  await expect(rec('Beta').getByTestId('register-fill-reg')).toBeVisible();
  await expect(page.getByTestId('register-fillin').getByTestId('save-failed')).toHaveCount(0);   // Alpha's refusal does not follow to Beta
  await page.getByTestId('register-cause-auth').click();
  const cause = (name: string) => page.getByTestId('register-cause-item').filter({ hasText: name });
  await cause('Alpha').getByTestId('register-cause-go').click();
  await page.getByTestId('register-cause-reg').fill('101/45');
  await page.getByTestId('register-cause-reg-save').click();
  await expect(cause('Alpha').getByTestId('save-failed')).toHaveText(SAID);
  await cause('Beta').getByTestId('register-cause-go').click();
  await expect(cause('Beta').getByTestId('register-cause-reg')).toBeVisible();
  await expect(page.getByTestId('register-cause').getByTestId('save-failed')).toHaveCount(0);
  await refuseWrite(page, undefined);
  await leave(page, errors);
});
