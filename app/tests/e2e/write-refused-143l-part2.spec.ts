import { expect, test, type Page } from '@playwright/test';
import { iphone } from './helpers/iphone';
import { setup } from './helpers/farm';
import { goTab } from './helpers/tabs';
import { REFUSE_READ_AFTER_WRITE, REFUSE_WRITE, armReadAfterWrite, readAfterWriteState, refuseWrite, rowsOf } from './helpers/refuse-write';

// hata-143l part 2: the second round of the settings-type cards (#1122 bekçi SHOULD 1-2, NIT 1-3, and the fertiliser-plan photo). Each refusal comes from the test side only (no app hook); a resilience test is never retried.
test.describe.configure({ retries: 0 });
test.use({ viewport: { width: 375, height: 812 }, serviceWorkers: 'block' });

const SAID = 'Κάτι πήγε στραβά. Δοκιμάστε ξανά.';
async function leave(page: Page, errors: string[]): Promise<void> { await page.goto('about:blank'); expect(errors).toEqual([]); }
const setting = async <T,>(page: Page, prefix: string): Promise<T | undefined> => (await rowsOf<{ key: string; value: T }>(page, 'settings')).find((r) => r.key.startsWith(prefix))?.value;
const refuseKey = (page: Page, keyPrefix: string) => refuseWrite(page, { store: 'settings', keyPrefix });
const K = '111111111111';

// The parcel's ΚΑΕΚ card on a farm that already has the phone copy of the number (typed before the server field was switched on), then the 0042 confirmation. Returns the card and the parcel id.
async function kaekOnServer(page: Page, phoneCopy: boolean) {
  await setup(page, true);
  await goTab(page, 'parcels');
  await page.getByTestId('parcel-open').first().click();
  let card = page.getByTestId('kaek-card');
  if (phoneCopy) { await card.getByTestId('kaek-edit').click(); await card.getByTestId('kaek-input').fill(K); await card.getByTestId('kaek-save').click(); await expect(card.getByTestId('kaek-value')).toHaveText(K); }
  await page.evaluate(() => new Promise<void>((ok) => { const r = indexedDB.open('aloni'); r.onsuccess = () => { const tx = r.result.transaction('settings', 'readwrite'); tx.objectStore('settings').put({ key: 'readiness', value: { migration: '0042' } }); tx.oncomplete = () => ok(); }; }));
  await page.reload();
  await goTab(page, 'parcels');
  await page.getByTestId('parcel-open').first().click();
  card = page.getByTestId('kaek-card');
  await expect(card.getByTestId('kaek-local')).toHaveCount(0);
  return card;
}
const phoneCopies = async (page: Page): Promise<number> => Object.keys((await setting<Record<string, string>>(page, 'kaek:')) ?? {}).length;

test('ΚΑΕΚ on the server: the number lands, the clean-up of the phone copy is refused: the card says so and keeps the form; the next tap finishes the clean-up and closes', async ({ page }) => {
  await page.addInitScript(REFUSE_WRITE);
  const errors = await iphone(page);
  const card = await kaekOnServer(page, true);
  expect(await phoneCopies(page)).toBe(1);
  await card.getByTestId('kaek-edit').click();
  await card.getByTestId('kaek-input').fill('222222222222'); await card.getByTestId('kaek-reason').fill('διόρθωση');
  await refuseKey(page, 'kaek:');
  await card.getByTestId('kaek-save').click();
  await expect(card.getByTestId('save-failed')).toHaveText(SAID);                  // the second write (the phone copy) was refused and the card says so
  await expect(card.getByTestId('kaek-form')).toBeVisible();
  expect((await rowsOf<{ kaek?: string }>(page, 'parcels'))[0]!.kaek).toBe('222222222222');   // the first write landed
  expect(await phoneCopies(page)).toBe(1);                                         // …and the stale phone copy is still there, which is why the message matters
  await refuseWrite(page, undefined);
  await card.getByTestId('kaek-save').click();
  await expect(card.getByTestId('kaek-form')).toHaveCount(0);
  await expect(card.getByTestId('kaek-value')).toHaveText('222222222222');
  await expect(card.getByTestId('save-failed')).toHaveCount(0);
  expect(await phoneCopies(page)).toBe(0);
  await leave(page, errors);
});

test('ΚΑΕΚ on the server: saving the SAME number again (nothing changed) still removes a stale phone copy', async ({ page }) => {
  const errors = await iphone(page);
  const card = await kaekOnServer(page, true);
  await page.evaluate((k) => new Promise<void>((ok) => { const r = indexedDB.open('aloni'); r.onsuccess = () => { const tx = r.result.transaction('parcels', 'readwrite'); const s = tx.objectStore('parcels'); const q = s.getAll(); q.onsuccess = () => { s.put({ ...(q.result as Array<Record<string, unknown>>)[0]!, kaek: k }); }; tx.oncomplete = () => ok(); }; }), K);   // the row already holds the number
  await page.reload(); await goTab(page, 'parcels'); await page.getByTestId('parcel-open').first().click();
  expect(await phoneCopies(page)).toBe(1);
  await expect(card.getByTestId('kaek-value')).toHaveText(K);
  await card.getByTestId('kaek-edit').click();
  await expect(card.getByTestId('kaek-input')).toHaveValue(K);
  await card.getByTestId('kaek-save').click();
  await expect(card.getByTestId('kaek-form')).toHaveCount(0);
  expect(await phoneCopies(page)).toBe(0);
  await leave(page, errors);
});

const toPlan = async (page: Page) => { await goTab(page, 'crops'); await page.getByTestId('crop-open').first().click(); await page.getByTestId('detail-planting').click(); return page.getByTestId('fert-plan').first(); };
const png = (page: Page, seed: number) => page.evaluate((s) => { const c = document.createElement('canvas'); c.width = 64; c.height = 48; const g = c.getContext('2d')!; g.fillStyle = `hsl(${s * 90},70%,50%)`; g.fillRect(0, 0, 64, 48); return c.toDataURL('image/png').split(',')[1]!; }, seed).then((b) => ({ name: 'p.png', mimeType: 'image/png', buffer: Buffer.from(b, 'base64') }));

test('fertiliser plan: a refused photo link says «something went wrong», shows no photo; picking again works', async ({ page }) => {
  await page.addInitScript(REFUSE_WRITE);
  const errors = await iphone(page);
  await setup(page, false);
  const card = await toPlan(page);
  const file = await png(page, 1);
  await card.getByTestId('fert-add').click();
  await card.getByTestId('fert-day').fill('20'); await card.getByTestId('fert-text').fill('Ουρία 20 kg/στρ.'); await card.getByTestId('fert-save').click();
  await expect(card.getByTestId('fert-item')).toHaveCount(1);
  await refuseKey(page, 'fert_plan:');
  await card.locator('input[type=file]').setInputFiles(file);
  await expect(card.getByTestId('save-failed')).toHaveText(SAID);
  await expect(card.getByTestId('fert-photo')).toHaveCount(0);
  expect(Object.values((await setting<Record<string, { photoId?: string }>>(page, 'fert_plan:')) ?? {}).filter((p) => p.photoId !== undefined)).toHaveLength(0);   // nothing linked
  await refuseWrite(page, undefined);
  await card.locator('input[type=file]').setInputFiles(file);
  await expect(card.getByTestId('fert-photo')).toBeVisible();
  await expect(card.getByTestId('save-failed')).toHaveCount(0);
  await expect(card.getByTestId('fert-item')).toHaveCount(1);
  await leave(page, errors);
});

// hata-143m (#1126 NIT 1): the photo is stored and linked, then the re-read is refused: the card shows the photo and does NOT say «failed» (picking again would store the same file a second time and leave one image unused).
test('fertiliser plan photo: the link is stored but the re-read is refused: the photo is shown, no «failed», one stored image, still linked after a reload', async ({ page }) => {
  await page.addInitScript(REFUSE_WRITE); await page.addInitScript(REFUSE_READ_AFTER_WRITE);
  const errors = await iphone(page);
  await setup(page, false);
  const card = await toPlan(page);
  await card.getByTestId('fert-add').click();
  await card.getByTestId('fert-day').fill('20'); await card.getByTestId('fert-text').fill('Ουρία 20 kg/στρ.'); await card.getByTestId('fert-save').click();
  await expect(card.getByTestId('fert-item')).toHaveCount(1);
  const before = (await rowsOf(page, 'media')).length;
  await armReadAfterWrite(page, { store: 'settings', keyPrefix: 'fert_plan:' });
  await card.locator('input[type=file]').setInputFiles(await png(page, 2));
  await expect.poll(() => readAfterWriteState(page)).toBe('refused');             // control: the link landed, THEN the read was refused
  await expect(card.getByTestId('fert-photo')).toBeVisible();
  expect(await card.getByTestId('save-failed').count()).toBe(0);
  expect((await rowsOf(page, 'media')).length).toBe(before + 1);                    // one image stored, no copy
  await page.reload();
  const again = await toPlan(page);
  await expect(again.getByTestId('fert-photo')).toBeVisible();
  await leave(page, errors);
});

test('fertiliser plan «remove»: the line is gone from the phone but the re-read is refused: the card does not say «failed», the line is gone and the undo is offered', async ({ page }) => {
  await page.addInitScript(REFUSE_WRITE); await page.addInitScript(REFUSE_READ_AFTER_WRITE);
  const errors = await iphone(page);
  await setup(page, false);
  const card = await toPlan(page);
  await card.getByTestId('fert-add').click();
  await card.getByTestId('fert-day').fill('20'); await card.getByTestId('fert-text').fill('Ουρία 20 kg/στρ.'); await card.getByTestId('fert-save').click();
  await expect(card.getByTestId('fert-item')).toHaveCount(1);
  await armReadAfterWrite(page, { store: 'settings', keyPrefix: 'fert_plan:' });
  await card.getByTestId('fert-remove').click();
  await expect.poll(() => readAfterWriteState(page)).toBe('refused');             // control: the write landed, THEN the read was refused
  await expect(page.getByTestId('toast')).toBeVisible();                           // the undo is offered (the row is really gone)
  expect(await card.getByTestId('save-failed').count()).toBe(0);
  expect(await card.getByTestId('fert-item').count()).toBe(0);
  await page.getByTestId('toast').getByRole('button', { name: 'Αναίρεση' }).click();   // hata-143m: the offer is real: the undo brings the line back, once
  await expect(card.getByTestId('fert-item')).toHaveCount(1);
  await expect(card.getByTestId('fert-item')).toContainText('Ουρία 20 kg/στρ.');
  expect(await card.getByTestId('save-failed').count()).toBe(0);
  await leave(page, errors);
});

// hata-143m (#1126 SHOULD 2): the remove WRITE itself is refused: no undo is offered (there is nothing to undo), the line stays, the card says «failed»; the next tap removes it and only then the undo comes.
test('fertiliser plan «remove»: a refused remove offers no undo and keeps the line; the next tap removes it and offers the undo', async ({ page }) => {
  await page.addInitScript(REFUSE_WRITE);
  const errors = await iphone(page);
  await setup(page, false);
  const card = await toPlan(page);
  await card.getByTestId('fert-add').click();
  await card.getByTestId('fert-day').fill('20'); await card.getByTestId('fert-text').fill('Ουρία 20 kg/στρ.'); await card.getByTestId('fert-save').click();
  await expect(card.getByTestId('fert-item')).toHaveCount(1);
  await refuseKey(page, 'fert_plan:');
  await card.getByTestId('fert-remove').click();
  await expect(card.getByTestId('save-failed')).toHaveText(SAID);
  expect((await page.getByTestId('toast').allTextContents()).join('')).not.toContain('Διαγράφηκε.');   // read at once, not a retrying check (a toast that goes away by itself would pass one); the «saved» toast of the add may still be up
  await expect(card.getByTestId('fert-item')).toHaveCount(1);
  await refuseWrite(page, undefined);
  await card.getByTestId('fert-remove').click();
  await expect(card.getByTestId('fert-item')).toHaveCount(0);
  await expect(page.getByTestId('toast').filter({ hasText: 'Διαγράφηκε.' })).toBeVisible();
  await page.getByTestId('toast').getByRole('button', { name: 'Αναίρεση' }).click();
  await expect(card.getByTestId('fert-item')).toHaveCount(1);
  await leave(page, errors);
});

test('«Λίπανση / Άρδευση» save: the record is stored but the re-read is refused: no «failed», the form closes, the record is shown once', async ({ page }) => {
  await page.addInitScript(REFUSE_WRITE); await page.addInitScript(REFUSE_READ_AFTER_WRITE);
  const errors = await iphone(page);
  await setup(page, true);
  await goTab(page, 'parcels');
  await page.getByTestId('parcel-open').first().click();
  const card = page.getByTestId('fieldwork');
  await card.getByTestId('work-add-fertilise').click();
  await card.getByTestId('work-nform').fill('ουρία'); await card.getByTestId('work-nkg').fill('4,5');
  await armReadAfterWrite(page, { store: 'settings', keyPrefix: 'field_work:' });
  await card.getByTestId('work-save').click();
  await expect.poll(() => readAfterWriteState(page)).toBe('refused');
  await expect(card.getByTestId('work-form')).toHaveCount(0);
  expect(await card.getByTestId('save-failed').count()).toBe(0);
  await expect(card.getByTestId('work-item')).toHaveCount(1);
  expect(((await setting<unknown[]>(page, 'field_work:')) ?? []).length).toBe(1);
  await leave(page, errors);
});

// hata-143m (#1126 SHOULD 1): two records; the one removed is gone from the phone but the re-read is refused: the card shows the other one only, no «failed», and a reload agrees (the fallback must DROP the removed row).
test('«Λίπανση / Άρδευση» remove: the record is removed but the re-read is refused: one record shown, no «failed», one stored, still one after a reload', async ({ page }) => {
  await page.addInitScript(REFUSE_WRITE); await page.addInitScript(REFUSE_READ_AFTER_WRITE);
  const errors = await iphone(page);
  await setup(page, true);
  await goTab(page, 'parcels');
  await page.getByTestId('parcel-open').first().click();
  const card = page.getByTestId('fieldwork');
  for (const [form, kg] of [['ουρία', '4,5'], ['νιτρικό', '3']]) {
    await card.getByTestId('work-add-fertilise').click();
    await card.getByTestId('work-nform').fill(form); await card.getByTestId('work-nkg').fill(kg);
    await card.getByTestId('work-save').click();
    await expect(card.getByTestId('work-form')).toHaveCount(0);
  }
  await expect(card.getByTestId('work-item')).toHaveCount(2);
  await armReadAfterWrite(page, { store: 'settings', keyPrefix: 'field_work:' });
  await card.getByTestId('work-item').filter({ hasText: 'ουρία' }).getByTestId('work-remove').click();
  await expect.poll(() => readAfterWriteState(page)).toBe('refused');             // control: the write landed, THEN the read was refused
  await expect(card.getByTestId('work-item')).toHaveCount(1);
  await expect(card.getByTestId('work-item')).toContainText('νιτρικό');
  expect(await card.getByTestId('save-failed').count()).toBe(0);
  expect(((await setting<unknown[]>(page, 'field_work:')) ?? []).length).toBe(1);
  await page.reload();
  await goTab(page, 'parcels');
  await page.getByTestId('parcel-open').first().click();
  await expect(page.getByTestId('fieldwork').getByTestId('work-item')).toHaveCount(1);
  await expect(page.getByTestId('fieldwork').getByTestId('work-item')).toContainText('νιτρικό');
  await leave(page, errors);
});

// NIT 1: Alpha's refusal is shown under Alpha; after opening Beta and coming back to Alpha it must not still be there (nothing was tried again).
test('register «needs completing»: coming back to a row after another one was opened does not show its old refusal', async ({ page }) => {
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
          tx.objectStore('products').put({ id: `h143l-p${n}`, farm_id: p.farm_id, name, type: 'fungicide', unit: 'kg' });
          tx.objectStore('job_plantings').put({ id: `h143l-l${n}`, farm_id: p.farm_id, job_id: `h143l-j${n}`, planting_id: p.id, area_str_treated: '0.25' });
          tx.objectStore('job_spray').put({ id: `h143l-s${n}`, farm_id: p.farm_id, job_id: `h143l-j${n}`, product_id: `h143l-p${n}`, sprayed_at: `2026-11-1${n}T08:00:00Z`, started_at: `2026-11-1${n}T07:00:00Z`, bbch: '14', dose_str: '0.025', dose_unit: 'ml/str' });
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
  await expect(rec('Alpha').getByTestId('save-failed')).toHaveText(SAID);          // control: the refusal is shown under Alpha
  await rec('Beta').getByTestId('register-fill-go').click();
  await rec('Alpha').getByTestId('register-fill-go').click();                      // back to Alpha, nothing tried again
  await expect(rec('Alpha').getByTestId('register-fill-reg')).toBeVisible();
  expect(await page.getByTestId('register-fillin').getByTestId('save-failed').count()).toBe(0);
  await page.getByTestId('register-cause-auth').click();
  const cause = (name: string) => page.getByTestId('register-cause-item').filter({ hasText: name });
  await cause('Alpha').getByTestId('register-cause-go').click();
  await page.getByTestId('register-cause-reg').fill('101/45');
  await page.getByTestId('register-cause-reg-save').click();
  await expect(cause('Alpha').getByTestId('save-failed')).toHaveText(SAID);
  await cause('Beta').getByTestId('register-cause-go').click();
  await cause('Alpha').getByTestId('register-cause-go').click();
  await expect(cause('Alpha').getByTestId('register-cause-reg')).toBeVisible();
  expect(await page.getByTestId('register-cause').getByTestId('save-failed').count()).toBe(0);
  await refuseWrite(page, undefined);
  await leave(page, errors);
});
