import { expect, test, type Page } from '@playwright/test';
import { iphone } from './helpers/iphone';
import { setup } from './helpers/farm';
import { goTab } from './helpers/tabs';
import { REFUSE_WRITE, refuseWrite, rowsOf } from './helpers/refuse-write';

// hata-143j (part 1): the things part 1 of hata-143i left: the first move of the phone notes to the server (a refusal part-way left some notes moved and the rest stuck behind a ConstraintError), the photo pick of the product and
// observation forms, the remove buttons of the seed card and the repeating jobs, and the parcel cut (its `catch {}` swallowed a refused write). The refusal comes from the TEST side only (no app hook); reads stay open; no retries.
test.describe.configure({ retries: 0 });
test.use({ viewport: { width: 375, height: 812 }, serviceWorkers: 'block' });

const PIXEL = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64');
async function leave(page: Page, errors: string[]): Promise<void> { await page.goto('about:blank'); expect(errors).toEqual([]); }
const failedIn = (page: Page, box: string) => page.getByTestId(box).getByTestId('save-failed');
const putSetting = (page: Page, key: string, value: unknown) => page.evaluate(([k, v]) => new Promise<void>((ok) => { const r = indexedDB.open('aloni'); r.onsuccess = () => { const tx = r.result.transaction('settings', 'readwrite'); tx.objectStore('settings').put({ key: k, value: v }); tx.oncomplete = () => ok(); }; }), [key, value] as const);
const setting = async (page: Page, key: string) => (await rowsOf<{ key: string; value: unknown }>(page, 'settings')).find((r) => r.key === key)?.value;
// refuses the ONE note whose text is «B» (the second of two), only while the flag is on: a refusal part-way through the move
const REFUSE_NOTE_B = `(() => {
  const orig = IDBObjectStore.prototype.add;
  IDBObjectStore.prototype.add = function (value) {
    if (this.name === 'day_notes' && value && value.text === 'B' && sessionStorage.getItem('__refuseNoteB') === '1') throw new DOMException('write refused by the test', 'UnknownError');
    return orig.apply(this, arguments);
  };
})();`;

test('first move of the phone notes to the server: a refusal part-way moves NONE; the rerun moves each note exactly once and removes the phone copy', async ({ page }) => {
  await page.addInitScript(REFUSE_NOTE_B);
  const errors = await iphone(page);
  await setup(page, true);
  const farm = String((await rowsOf<{ farm_id: string }>(page, 'parcels'))[0]!.farm_id);
  await putSetting(page, `tomorrow_notes:${farm}`, [{ id: 'n-a', day: '2030-01-02', text: 'A', byWorker: false }, { id: 'n-b', day: '2030-01-03', text: 'B', byWorker: false }]);
  await putSetting(page, 'readiness', { migration: '0039' });
  await page.evaluate(() => sessionStorage.setItem('__refuseNoteB', '1'));
  await page.goto('about:blank'); await page.goto('/#/own/today/sheet/jobs/all');
  await expect(failedIn(page, 'notes')).toBeVisible();                                  // said, not swallowed
  expect(await rowsOf(page, 'day_notes')).toHaveLength(0);                              // on main the first note was already on the server
  expect(await rowsOf<{ table: string }>(page, 'outbox').then((o) => o.filter((x) => x.table === 'day_notes'))).toHaveLength(0);
  expect(await setting(page, `tomorrow_notes:${farm}`)).toHaveLength(2);                // the phone copy is untouched
  await page.evaluate(() => sessionStorage.removeItem('__refuseNoteB'));
  await page.goto('about:blank'); await page.goto('/#/own/today/sheet/jobs/all');       // the control step: the rerun writes each note once
  await expect(page.getByTestId('sheet-jobs')).toBeVisible();
  await expect.poll(async () => (await rowsOf<{ text: string }>(page, 'day_notes')).map((n) => n.text).sort()).toEqual(['A', 'B']);
  expect(await rowsOf<{ table: string }>(page, 'outbox').then((o) => o.filter((x) => x.table === 'day_notes'))).toHaveLength(2);
  await expect.poll(() => setting(page, `tomorrow_notes:${farm}`)).toBeUndefined();
  await expect(failedIn(page, 'notes')).toHaveCount(0);
  await leave(page, errors);
});

test('product and observation photo: a refused photo says so (its own message), keeps the form, stores nothing; the next pick shows the photo', async ({ page }) => {
  await page.addInitScript(REFUSE_WRITE);
  const errors = await iphone(page);
  const alert = (text: RegExp) => page.getByRole('alert').filter({ hasText: text });
  await goTab(page, 'stock'); await page.getByTestId('empty-state').locator('button').click();
  await page.locator('main input.input').nth(0).fill('Kocide 2000');
  await refuseWrite(page, { store: 'media' });
  await page.locator('input[type=file]').setInputFiles({ name: 'r.png', mimeType: 'image/png', buffer: PIXEL });
  await expect(alert(/Δεν αποθηκεύτηκε η φωτογραφία/)).toBeVisible();
  await expect(page.locator('main .photo')).toHaveCount(0);
  await expect(page.locator('main input.input').nth(0)).toHaveValue('Kocide 2000');
  expect(await rowsOf(page, 'media')).toHaveLength(0);
  await refuseWrite(page, undefined);
  await page.locator('input[type=file]').setInputFiles({ name: 'r.png', mimeType: 'image/png', buffer: PIXEL });
  await expect(page.locator('main .photo')).toHaveCount(1);
  await expect(alert(/Δεν αποθηκεύτηκε η φωτογραφία/)).toHaveCount(0);
  expect(await rowsOf(page, 'media')).toHaveLength(1);
  await leave(page, errors);
});

test('observation photo: a refused photo says so (its own message), keeps the kind, stores nothing; the next pick shows the photo', async ({ page }) => {
  await page.addInitScript(REFUSE_WRITE);
  const alert = (text: RegExp) => page.getByRole('alert').filter({ hasText: text });
  const errors2 = await iphone(page);
  await setup(page, false);
  await page.locator('nav.tabs [data-tab="today"]').click();
  await page.getByTestId('quick-open').click(); await page.getByTestId('quick-observe').click();
  const obs = page.getByTestId('observation-form');
  await page.getByTestId('kind-pest').click();
  const media = (await rowsOf(page, 'media')).length;
  await refuseWrite(page, { store: 'media' });
  await obs.locator('input[type=file]').setInputFiles({ name: 'r.png', mimeType: 'image/png', buffer: PIXEL });
  await expect(alert(/Δεν αποθηκεύτηκε η φωτογραφία/)).toBeVisible();
  await expect(obs.locator('.photo')).toHaveCount(0);
  await expect(page.getByTestId('kind-pest')).toHaveAttribute('aria-pressed', 'true');
  expect((await rowsOf(page, 'media')).length).toBe(media);
  await refuseWrite(page, undefined);
  await obs.locator('input[type=file]').setInputFiles({ name: 'r.png', mimeType: 'image/png', buffer: PIXEL });
  await expect(obs.locator('.photo')).toHaveCount(1);
  await expect(alert(/Δεν αποθηκεύτηκε η φωτογραφία/)).toHaveCount(0);
  expect((await rowsOf(page, 'media')).length).toBe(media + 1);
  await leave(page, errors2);
});

test('seed card and repeating job «remove»: a refused write is said, the line stays; the next tap removes it once', async ({ page }) => {
  await page.addInitScript(REFUSE_WRITE);
  const errors = await iphone(page);
  await setup(page, false);
  await goTab(page, 'crops'); await page.getByTestId('crop-open').filter({ hasText: 'Σπανάκι' }).click();
  await page.getByTestId('crop-history').locator('summary').click();
  const seed = page.getByTestId('seed-card');
  await seed.getByTestId('seed-edit').click(); await seed.getByTestId('seed-input').fill('0,6'); await seed.getByTestId('seed-save').click();
  await expect(seed.getByTestId('seed-rate')).toHaveText('Δόση σποράς που γράψατε: 0,6 kg/στρ.');
  await seed.getByTestId('seed-edit').click();
  await refuseWrite(page, { store: 'settings', keyPrefix: 'seed_rate:' });
  await seed.getByTestId('seed-remove').click();
  await expect(failedIn(page, 'seed-card')).toBeVisible();
  await expect(seed.getByTestId('seed-form')).toBeVisible();
  await expect(seed.getByTestId('seed-rate')).toHaveText('Δόση σποράς που γράψατε: 0,6 kg/στρ.');
  await refuseWrite(page, undefined);
  await seed.getByTestId('seed-remove').click();
  await expect(seed.getByTestId('seed-rate')).toContainText('Δεν έχει καταχωριστεί');
  await expect(seed.getByTestId('seed-form')).toHaveCount(0);

  await page.locator('nav.tabs [data-tab="today"]').click();
  await page.getByTestId('jobs-none').evaluate((el) => (el as HTMLElement).click());
  const rec = page.getByTestId('recurring');
  await rec.getByTestId('rec-add').click(); await rec.getByTestId('rec-title').fill('Έλεγχος χωραφιού'); await rec.getByTestId('rec-save').click();
  await expect(rec.getByTestId('rec-rule')).toHaveCount(1);
  await refuseWrite(page, { store: 'settings', keyPrefix: 'recurring:' });
  await rec.getByTestId('rec-remove').click();
  await expect(failedIn(page, 'recurring')).toBeVisible();
  await expect(rec.getByTestId('rec-rule')).toHaveCount(1);
  await refuseWrite(page, undefined);
  await rec.getByTestId('rec-remove').click();
  await expect(rec.getByTestId('rec-rule')).toHaveCount(0);
  await expect(failedIn(page, 'recurring')).toHaveCount(0);
  await leave(page, errors);
});

test('parcel cut: a refused write is said (it was swallowed), the form keeps the method and the day, nothing is stored; the next tap saves one', async ({ page }) => {
  await page.addInitScript(REFUSE_WRITE);
  await page.clock.setFixedTime(new Date('2026-11-23T10:00:00Z'));
  const errors = await iphone(page);
  await page.getByTestId('empty-state').locator('button').nth(1).click();
  await expect(page.getByTestId('today-counts')).toBeVisible();
  await goTab(page, 'parcels'); await page.getByTestId('parcel-open').filter({ hasText: 'Νότιος Κάμπος' }).click();
  const cut = page.getByTestId('parcel-cut');
  await cut.getByTestId('cut-open').click();
  await cut.getByTestId('cut-method-hand').click(); await cut.getByTestId('cut-day').fill('2026-11-21');
  const cuts = async () => ((await rowsOf<{ key: string; value: unknown[] }>(page, 'settings')).find((r) => r.key.startsWith('cuts:'))?.value ?? []).length;   // the Demo farm already has one cut
  const had = await cuts();
  await refuseWrite(page, { store: 'settings', keyPrefix: 'cuts:' });
  await cut.getByTestId('cut-save').click();
  await expect(failedIn(page, 'parcel-cut')).toBeVisible();
  await expect(cut.getByTestId('cut-form')).toBeVisible();
  await expect(cut.getByTestId('cut-method-hand')).toHaveAttribute('aria-pressed', 'true');
  await expect(cut.getByTestId('cut-day')).toHaveValue('2026-11-21');
  await expect(cut.getByTestId('cut-last')).toHaveCount(0);
  expect(await cuts()).toBe(had);
  await refuseWrite(page, undefined);
  await cut.getByTestId('cut-save').click();
  await expect(cut.getByTestId('cut-last')).toBeVisible();
  await expect(failedIn(page, 'parcel-cut')).toHaveCount(0);
  expect(await cuts()).toBe(had + 1);
  await leave(page, errors);
});

test('new worker (Εργάτες): a refused write keeps the typed name, says so and stores nothing; the next tap saves one', async ({ page }) => {
  await page.addInitScript(REFUSE_WRITE);
  const errors = await iphone(page);
  await goTab(page, 'more'); await page.getByTestId('open-workers').click();
  await page.getByTestId('worker-name').fill('Γιώργος');
  await refuseWrite(page, { store: 'workers' });
  await page.getByTestId('worker-add').click();
  await expect(page.getByTestId('save-failed')).toBeVisible();
  await expect(page.getByTestId('worker-name')).toHaveValue('Γιώργος');
  await expect(page.getByTestId('worker-add')).toBeEnabled();
  expect(await rowsOf(page, 'workers')).toHaveLength(0);
  await refuseWrite(page, undefined);
  await page.getByTestId('worker-add').click();                                         // the control step: the next tap writes exactly once
  await expect(page.getByTestId('worker')).toHaveCount(1);
  await expect(page.getByTestId('worker-name')).toHaveValue('');
  expect(await rowsOf(page, 'workers')).toHaveLength(1);
  await expect(page.getByTestId('save-failed')).toHaveCount(0);
  await leave(page, errors);
});
