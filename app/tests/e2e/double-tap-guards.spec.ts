import { expect, test, type Page } from '@playwright/test';
import { iphone } from './helpers/iphone';
import { setup, spray, openHistory } from './helpers/farm';
import { goTab } from './helpers/tabs';

// hata-12 (meeting 2026-11-30, M09 / R7): a double tap on a save button wrote two rows in six more places (the shared useSubmit guard was missing). Each test taps the button twice in one moment and counts the rows the tap left behind.
test.use({ viewport: { width: 375, height: 812 } });

const all = <T,>(page: Page, store: string) => page.evaluate((s) => new Promise<T[]>((res) => { const r = indexedDB.open('aloni'); r.onsuccess = () => { const q = r.result.transaction(s).objectStore(s).getAll(); q.onsuccess = () => res(q.result as T[]); }; }), store);
const confirm = (page: Page, migration: string) => page.evaluate((m) => new Promise<void>((ok) => { const r = indexedDB.open('aloni'); r.onsuccess = () => { const tx = r.result.transaction('settings', 'readwrite'); tx.objectStore('settings').put({ key: 'readiness', value: { migration: m } }); tx.oncomplete = () => ok(); }; }), migration);
const outboxOf = async (page: Page, table: string) => (await all<{ table: string }>(page, 'outbox')).filter((o) => o.table === table).length;

test('wait entry: a double tap on «Αποθήκευση» writes ONE correction row', async ({ page }) => {
  const errors = await iphone(page);
  await setup(page, false);
  await spray(page);
  await page.getByTestId('spray-save').click();
  await openHistory(page);
  await page.getByTestId('wait-open').click();
  await page.getByTestId('wait-phi').fill('7'); await page.getByTestId('wait-rei').fill('24'); await page.getByTestId('wait-reason').fill('τιμές από την ετικέτα');
  await page.getByTestId('wait-save').dblclick();
  await expect(page.getByTestId('wait-entry')).toHaveCount(0);
  await page.waitForTimeout(500);
  expect(await all(page, 'job_spray')).toHaveLength(2);   // the original and exactly one amending row
  expect(errors).toEqual([]);
});

test('notes for tomorrow (worker phone): a double tap on «Προσθήκη» adds ONE note', async ({ page }) => {
  await iphone(page);
  await page.getByTestId('empty-state').locator('button').nth(1).click();
  await expect(page.getByTestId('today-counts')).toBeVisible();
  await page.locator('nav.tabs [data-tab="more"]').click();
  await page.getByTestId('open-worker-view').click();
  await page.getByTestId('note-text').fill('Να φέρουμε κλούβες');
  await page.getByTestId('note-add').dblclick();
  await expect(page.getByTestId('note')).toHaveCount(1);
  await page.waitForTimeout(500);
  await expect(page.getByTestId('note')).toHaveCount(1);
});

test('notes for tomorrow (server mode): a double tap writes ONE row', async ({ page }) => {
  await iphone(page);
  await setup(page, true);
  await confirm(page, '0039');
  await page.goto('about:blank');
  await page.goto('/#/own/today/sheet/jobs/all');
  const sheet = page.getByTestId('sheet-jobs');
  await expect(sheet).toBeVisible();
  await sheet.getByTestId('note-text').fill('Ποτίστε το σπανάκι');
  await sheet.getByTestId('note-add').dblclick();
  await expect(sheet.getByTestId('note')).toHaveCount(1);
  await page.waitForTimeout(500);
  expect(await all(page, 'day_notes')).toHaveLength(1);
});

test('season target (server mode): a double tap on save writes ONE row', async ({ page }) => {
  await iphone(page);
  await setup(page, true);
  await confirm(page, '0041');
  const crops = await all<{ id: string; slug: string }>(page, 'crops');
  await page.goto('about:blank');
  await page.goto(`/#/own/today/sheet/crop/${crops.find((c) => c.slug === 'spinach')!.id}`);
  const crop = page.getByTestId('sheet-crop');
  await expect(crop).toBeVisible();
  await crop.getByTestId('target-edit').click();
  await crop.getByTestId('target-crates').fill('120'); await crop.getByTestId('target-since').fill('2026-11-01');
  await crop.getByTestId('target-save').dblclick();
  await expect(crop).toContainText('120 κλούβες από');
  await page.waitForTimeout(500);
  expect(await all(page, 'crop_targets')).toHaveLength(1);
  expect(await outboxOf(page, 'crop_targets')).toBe(1);
});

test('label approval: a double tap on «Αποθήκευση» signs ONCE; a double tap on «Αρχειοθέτηση» archives ONCE', async ({ page }) => {
  await iphone(page);
  await setup(page, false);
  await goTab(page, 'stock');
  await page.getByTestId('labeluse-open').click();
  const before = await outboxOf(page, 'label_uses');
  await page.getByTestId('signoff-open').click();
  await page.locator('input.input').nth(0).fill('Test Agronomist');
  await page.getByTestId('signoff-save').dblclick();
  await expect(page.getByTestId('signoff-form')).toHaveCount(0);
  await page.waitForTimeout(500);
  expect(await outboxOf(page, 'label_uses') - before).toBe(1);
  const signed = await outboxOf(page, 'label_uses');
  await page.getByRole('button', { name: 'Αρχειοθέτηση' }).dblclick();
  await expect(page.getByTestId('labeluse')).toHaveCount(0);
  await page.waitForTimeout(500);
  expect(await outboxOf(page, 'label_uses') - signed).toBe(1);
});

test('register fill-in: a double tap on «Αποθήκευση» of the registration number writes ONE product row', async ({ page }) => {
  await iphone(page);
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
        tx.objectStore('products').put({ id: 'dt-pa', farm_id: p.farm_id, name: 'Alpha', type: 'fungicide', unit: 'kg' });
        tx.objectStore('job_plantings').put({ id: 'dt-l1', farm_id: p.farm_id, job_id: 'dt-j1', planting_id: p.id, area_str_treated: '0.25' });
        tx.objectStore('job_spray').put({ id: 'dt-s1', farm_id: p.farm_id, job_id: 'dt-j1', product_id: 'dt-pa', sprayed_at: '2026-11-11T08:00:00Z', started_at: '2026-11-11T07:00:00Z', bbch: '14', dose_str: '0.025', dose_unit: 'ml/str' });
      };
    };
  }));
  await page.reload();
  await page.locator('nav.tabs [data-tab="more"]').click();
  await page.getByTestId('open-register').click();
  const rec = page.getByTestId('register-fillin-rec').filter({ hasText: 'Alpha' });
  await rec.getByTestId('register-fill-go').first().click();
  await page.getByTestId('register-fill-reg').fill('101/45');
  const before = await outboxOf(page, 'products');
  await page.getByTestId('register-fill-reg-save').dblclick();
  await expect(page.getByTestId('register-fill-reg')).toHaveCount(0);
  await page.waitForTimeout(500);
  expect(await outboxOf(page, 'products') - before).toBe(1);
});
