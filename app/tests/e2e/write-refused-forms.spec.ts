import { expect, test, type Page } from '@playwright/test';
import { athensDateTime, TEST_NOW } from '../helpers/clock';
import { fixClock } from './helpers/clock';
import { setup } from './helpers/farm';
import { iphone } from './helpers/iphone';
import { REFUSE_WRITE, refuseWrite, rowsOf } from './helpers/refuse-write';
import { settleHistory } from './helpers/sheet';
import { goTab, openOrders } from './helpers/tabs';

// hata-143i (part 1): the forms that write a record a person relies on. On main most of them used `useSubmit()` WITHOUT the report flag, so a refused write ended as an uncaught rejection and the form said nothing
// (the person thought it was saved); two (seed rate, repeating job) caught it but told «write a number / write what the job is» about a value that was fine; the register's grouped list had no guard at all.
// Now each keeps the form open with what was typed, says so (the existing «Κάτι πήγε στραβά. Δοκιμάστε ξανά.»), writes nothing, and the next tap writes exactly once. The refusal comes from the test side only (no app hook).
test.describe.configure({ retries: 0 });
test.use({ viewport: { width: 375, height: 812 }, serviceWorkers: 'block' });

async function leave(page: Page, errors: string[]): Promise<void> { await page.goto('about:blank'); expect(errors).toEqual([]); }
const count = async (page: Page, store: string): Promise<number> => (await rowsOf(page, store)).length;
const failedIn = (page: Page, box: string) => page.getByTestId(box).getByTestId('save-failed');

test('new parcel, planting and product: a refused write keeps the form and what was typed, says so and saves nothing (the planting and its new crop go together or not at all); the next tap saves one', async ({ page }) => {
  await page.addInitScript(REFUSE_WRITE);
  const errors = await iphone(page);
  const inputs = page.locator('main input.input');
  await goTab(page, 'parcels'); await page.getByTestId('empty-state').locator('button').click();
  await inputs.nth(0).fill('Κάτω Κάμπος'); await inputs.nth(1).fill('0,5');
  await refuseWrite(page, { store: 'parcels' });
  await page.getByTestId('parcel-save').click();
  await expect(page.getByTestId('save-failed')).toBeVisible();
  await expect(inputs.nth(0)).toHaveValue('Κάτω Κάμπος');
  await expect(page.getByTestId('parcel-save')).toBeEnabled();
  expect(await count(page, 'parcels')).toBe(0);
  await refuseWrite(page, undefined);
  await page.getByTestId('parcel-save').click();                                       // the control step: the next tap writes exactly once
  await expect(page.getByTestId('parcel-save')).toBeHidden();
  expect(await count(page, 'parcels')).toBe(1);
  await settleHistory(page);

  await goTab(page, 'crops'); await page.getByTestId('empty-state').locator('button').click();
  await page.getByRole('button', { name: 'Κάτω Κάμπος' }).click(); await page.getByRole('button', { name: 'Σπανάκι' }).click();
  await inputs.nth(0).fill('0,25');
  await refuseWrite(page, { store: 'plantings' });                                      // the crop row is written first, in the same transaction: it must not stay alone
  await page.getByTestId('planting-save').click();
  await expect(page.getByTestId('save-failed')).toBeVisible();
  await expect(inputs.nth(0)).toHaveValue('0,25');
  await expect(page.getByRole('button', { name: 'Σπανάκι' })).toHaveAttribute('aria-pressed', 'true');
  expect(await count(page, 'plantings')).toBe(0);
  expect(await count(page, 'crops')).toBe(0);
  await refuseWrite(page, undefined);
  await page.getByTestId('planting-save').click();
  await expect(page.getByTestId('planting-save')).toBeHidden();
  expect(await count(page, 'plantings')).toBe(1);
  expect(await count(page, 'crops')).toBe(1);

  await goTab(page, 'stock'); await page.getByTestId('empty-state').locator('button').click();
  await inputs.nth(0).fill('Kocide 2000');
  await page.getByRole('button', { name: 'Μυκητοκτόνο' }).click(); await page.getByRole('button', { name: 'Κιλά (kg)' }).click();
  await refuseWrite(page, { store: 'products' });
  await page.getByTestId('product-save').click();
  await expect(page.getByTestId('save-failed')).toBeVisible();
  await expect(inputs.nth(0)).toHaveValue('Kocide 2000');
  await expect(page.getByRole('button', { name: 'Μυκητοκτόνο' })).toHaveAttribute('aria-pressed', 'true');
  expect(await count(page, 'products')).toBe(0);
  await refuseWrite(page, undefined);
  await page.getByTestId('product-save').click();
  await expect(page.getByTestId('product-save')).toBeHidden();
  expect(await count(page, 'products')).toBe(1);
  await leave(page, errors);
});

test('owner job and observation: a refused write keeps the form (the dose, the chosen plantings and kind), says so and writes nothing (the job and its planting links go together or not at all); the next tap saves one', async ({ page }) => {
  await page.addInitScript(REFUSE_WRITE);
  const errors = await iphone(page);
  await setup(page, true);
  await page.getByTestId('job-open').click();
  await page.getByRole('button', { name: 'Σπανάκι · Κάτω Κάμπος' }).click();
  await page.getByRole('button', { name: 'Kocide 2000' }).click();
  await page.getByTestId('job-dose-same').click();
  await page.getByRole('button', { name: 'Γιώργος' }).click();
  const jobs = await count(page, 'jobs');
  await refuseWrite(page, { store: 'job_plantings' });                                  // written after the job row, in the same transaction: the job must not stay alone
  await page.getByTestId('job-save').click();
  await expect(page.getByTestId('save-failed')).toBeVisible();
  await expect(page.getByTestId('job-dose')).toHaveValue('0,025');
  await expect(page.getByRole('button', { name: 'Γιώργος' })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByTestId('job-error')).toHaveCount(0);                           // the values are complete: this is not the «missing» message
  expect(await count(page, 'jobs')).toBe(jobs);
  await refuseWrite(page, undefined);
  await page.getByTestId('job-save').click();
  await expect(page.getByTestId('job-saved')).toBeVisible();
  expect(await count(page, 'jobs')).toBe(jobs + 1);

  await page.locator('nav.tabs [data-tab="today"]').click();
  await page.getByTestId('quick-open').click(); await page.getByTestId('quick-observe').click();
  const obs = page.getByTestId('observation-form');
  await obs.getByRole('button', { name: 'Κάτω Κάμπος' }).click();                          // by name: the parcel list draws after the form, a bare first button was the first KIND
  await expect(obs.getByRole('button', { name: 'Κάτω Κάμπος' })).toHaveAttribute('aria-pressed', 'true');
  await page.getByTestId('kind-pest').click();
  await expect(page.getByTestId('kind-pest')).toHaveAttribute('aria-pressed', 'true');
  const seen = await count(page, 'observations');
  await refuseWrite(page, { store: 'observations' });
  await page.getByTestId('observe-save').click();
  await expect(page.getByTestId('save-failed')).toBeVisible();
  await expect(page.getByTestId('kind-pest')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByTestId('observe-error')).toHaveCount(0);
  expect(await count(page, 'observations')).toBe(seen);
  await refuseWrite(page, undefined);
  await page.getByTestId('observe-save').click();
  await expect(page.getByTestId('observe-saved')).toBeVisible();
  expect(await count(page, 'observations')).toBe(seen + 1);
  await leave(page, errors);
});

test('worker card, seed rate, tomorrow note and repeating job: a refused write keeps what was typed, says so (a good number is not called a bad number) and stores nothing; the next tap saves one', async ({ page }) => {
  await page.addInitScript(REFUSE_WRITE);
  const errors = await iphone(page);
  await setup(page, false);
  await goTab(page, 'more'); await page.getByTestId('open-workers').click();
  await page.getByTestId('worker-open').first().click();
  const card = page.getByTestId('worker-card');
  await card.getByTestId('wcard-surname').fill('Παπαδόπουλος');
  await refuseWrite(page, { store: 'settings', keyPrefix: 'worker_card:' });
  await card.getByTestId('wcard-save').click();
  await expect(card.getByTestId('save-failed')).toBeVisible();
  await expect(card.getByTestId('wcard-saved')).toHaveCount(0);                         // «saved» is never claimed
  await expect(card.getByTestId('wcard-surname')).toHaveValue('Παπαδόπουλος');
  await refuseWrite(page, undefined);
  await card.getByTestId('wcard-save').click();
  await expect(card.getByTestId('wcard-saved')).toBeVisible();
  await expect(card.getByTestId('save-failed')).toHaveCount(0);
  await card.getByTestId('sheet-close').click();

  await goTab(page, 'crops'); await page.getByTestId('crop-open').filter({ hasText: 'Σπανάκι' }).click();
  await page.getByTestId('crop-history').locator('summary').click();
  const seed = page.getByTestId('seed-card');
  await seed.getByTestId('seed-edit').click();
  await seed.getByTestId('seed-input').fill('0,6');
  await refuseWrite(page, { store: 'settings', keyPrefix: 'seed_rate:' });
  await seed.getByTestId('seed-save').click();
  await expect(seed.getByTestId('save-failed')).toBeVisible();
  await expect(seed.getByTestId('seed-error')).toHaveCount(0);                          // on main: «Γράψτε αριθμό μεγαλύτερο από 0» for a good number
  await expect(seed.getByTestId('seed-input')).toHaveValue('0,6');
  await expect(seed.getByTestId('seed-rate')).toContainText('Δεν έχει καταχωριστεί');
  await refuseWrite(page, undefined);
  await seed.getByTestId('seed-save').click();
  await expect(seed.getByTestId('seed-rate')).toHaveText('Δόση σποράς που γράψατε: 0,6 kg/στρ.');

  await page.locator('nav.tabs [data-tab="today"]').click();
  await page.getByTestId('jobs-none').evaluate((el) => (el as HTMLElement).click());
  const notes = page.getByTestId('notes');
  await notes.getByTestId('note-text').fill('Να φέρουμε κλούβες');
  await refuseWrite(page, { store: 'settings', keyPrefix: 'tomorrow_notes:' });
  await notes.getByTestId('note-add').click();
  await expect(failedIn(page, 'notes')).toBeVisible();
  await expect(notes.getByTestId('note')).toHaveCount(0);
  await expect(notes.getByTestId('note-text')).toHaveValue('Να φέρουμε κλούβες');
  await refuseWrite(page, undefined);
  await notes.getByTestId('note-add').click();
  await expect(notes.getByTestId('note')).toHaveCount(1);
  await expect(notes.getByTestId('note-text')).toHaveValue('');

  const rec = page.getByTestId('recurring');
  await rec.getByTestId('rec-add').click();
  await rec.getByTestId('rec-title').fill('Έλεγχος χωραφιού');
  await refuseWrite(page, { store: 'settings', keyPrefix: 'recurring:' });
  await rec.getByTestId('rec-save').click();
  await expect(failedIn(page, 'recurring')).toBeVisible();
  await expect(rec.getByTestId('rec-error')).toHaveCount(0);                            // on main: «Γράψτε τι είναι η δουλειά» for a title that was written
  await expect(rec.getByTestId('rec-title')).toHaveValue('Έλεγχος χωραφιού');
  await expect(rec.getByTestId('rec-rule')).toHaveCount(0);
  await refuseWrite(page, undefined);
  await rec.getByTestId('rec-save').click();
  await expect(rec.getByTestId('rec-rule')).toHaveCount(1);
  await leave(page, errors);
});

test('register «needs completing» (grouped by cause and per record): a refused registration number is said, stays typed and changes no product; the next tap writes it once', async ({ page }) => {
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
          tx.objectStore('products').put({ id: `h143i-p${n}`, farm_id: p.farm_id, name, type: 'fungicide', unit: 'kg' });
          tx.objectStore('job_plantings').put({ id: `h143i-l${n}`, farm_id: p.farm_id, job_id: `h143i-j${n}`, planting_id: p.id, area_str_treated: '0.25' });
          tx.objectStore('job_spray').put({ id: `h143i-s${n}`, farm_id: p.farm_id, job_id: `h143i-j${n}`, product_id: `h143i-p${n}`, sprayed_at: `2026-11-1${n}T08:00:00Z`, started_at: `2026-11-1${n}T07:00:00Z`, bbch: '14', dose_str: '0.025', dose_unit: 'ml/str' });
        }
      };
    };
  }));
  await page.reload();
  await goTab(page, 'more'); await page.getByTestId('open-register').click();
  const regOf = async (id: string) => (await rowsOf<{ id: string; reg_no?: string }>(page, 'products')).find((p) => p.id === id)?.reg_no;
  await page.getByTestId('register-cause-auth').click();
  await page.getByTestId('register-cause-item').filter({ hasText: 'Alpha' }).getByTestId('register-cause-go').click();
  await page.getByTestId('register-cause-reg').fill('101/45');
  await refuseWrite(page, { store: 'products' });
  await page.getByTestId('register-cause-reg-save').click();
  await expect(failedIn(page, 'register-cause')).toBeVisible();
  await expect(page.getByTestId('register-cause-reg')).toHaveValue('101/45');
  const rec = page.getByTestId('register-fillin-rec').filter({ hasText: 'Beta' }).locator('[data-code="missing_authorisation_number"]');
  await rec.getByTestId('register-fill-go').click();
  await page.getByTestId('register-fill-reg').fill('202/45');
  await page.getByTestId('register-fill-reg-save').click();
  await expect(failedIn(page, 'register-fillin')).toBeVisible();
  await expect(page.getByTestId('register-fill-reg')).toHaveValue('202/45');
  expect(await regOf('h143i-p1')).toBeUndefined();
  expect(await regOf('h143i-p2')).toBeUndefined();
  await refuseWrite(page, undefined);
  await page.getByTestId('register-fill-reg-save').click();                              // the control steps: each next tap writes its number once
  await expect.poll(() => regOf('h143i-p2')).toBe('202/45');
  await page.getByTestId('register-cause-reg-save').click();
  await expect.poll(() => regOf('h143i-p1')).toBe('101/45');
  await expect(page.getByTestId('save-failed')).toHaveCount(0);
  await leave(page, errors);
});

const backup = (data: object) => ({ name: 'klouves-backup.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify({ app: 'klouves', at: TEST_NOW, data })) });

test('orders import: a refused write is said, the new orders do not stay under the old crop matching (both keys or none), and picking the same file again saves it', async ({ page }) => {
  await page.addInitScript(REFUSE_WRITE);
  await fixClock(page);
  const errors = await iphone(page);
  await goTab(page, 'more');
  await openOrders(page, 'klouves');
  const day = athensDateTime(Date.parse(TEST_NOW)).slice(0, 10);
  const file = backup({ 'klv.db.cfg': { products: [{ id: 'p1', name: 'Σπανάκι' }], clients: [] }, [`klv.db.day.${day}`]: { orders: { c1: { p1: 2.5 } } } });
  const keys = async () => (await rowsOf<{ key: string }>(page, 'settings')).map((r) => r.key).filter((k) => k.startsWith('klouves_'));
  await refuseWrite(page, { store: 'settings', keyPrefix: 'klouves_cropmap:' });         // the second of the two writes
  await page.getByTestId('orders-file').setInputFiles(file);
  await expect(page.getByTestId('save-failed')).toBeVisible();
  await expect(page.getByTestId('orders-spinach-week')).toHaveCount(0);
  expect(await keys()).toEqual([]);
  await refuseWrite(page, undefined);
  await page.getByTestId('orders-file').setInputFiles(file);
  await expect(page.getByTestId('orders-spinach-week')).toBeVisible();
  await expect(page.getByTestId('save-failed')).toHaveCount(0);
  expect((await keys()).length).toBe(2);
  await leave(page, errors);
});
