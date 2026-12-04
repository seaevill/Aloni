import { expect, test, type Page } from '@playwright/test';
import { goTab } from './helpers/tabs';
import { iphone } from './helpers/iphone';
import { athensInput } from './helpers/clock';
import { setup } from './helpers/farm';
import { closeHistory } from './helpers/farm';
import { REFUSE_WRITE, refuseWrite, rowsOf } from './helpers/refuse-write';

// hata-143b: the harvest record is written, then the «where did it go» note (settings key harvest_dest:<farm>) is REFUSED. Before the fix the record stayed, the form stayed open and the button was free, so the next tap wrote a SECOND
// harvest (new id) — a duplicate of an append-only legal record. Now both writes are ONE transaction: a refusal of either leaves NOTHING behind, the form keeps what was typed, and the tap that works writes exactly one record.
// Test-side refusal only (no app hook); ONLY the settings keys that start with «harvest_dest:» are refused, so the harvest write itself passes.
test.describe.configure({ retries: 0 });
test.use({ viewport: { width: 375, height: 812 } });

test('harvest + destination: the destination write is refused, two taps never leave a second record; the one that works writes ONE record with what was typed', async ({ page }) => {
  await page.addInitScript(REFUSE_WRITE);
  const errors = await iphone(page);
  await setup(page, true);
  await closeHistory(page);
  const before = (await rowsOf(page, 'job_harvest')).length;
  await page.getByTestId('harvest-open').click();
  await page.getByTestId('harvest-chip').filter({ hasText: 'Σπανάκι' }).first().click();
  for (let i = 0; i < 3; i += 1) await page.getByTestId('harvest-more').click();
  await page.getByTestId('harvest-cutby-option').first().click();
  await page.getByTestId('harvest-dest-store').click();
  await refuseWrite(page, { store: 'settings', keyPrefix: 'harvest_dest:' });
  for (let tap = 0; tap < 2; tap += 1) {
    await page.getByTestId('harvest-save').click();
    await expect(page.getByTestId('save-failed')).toBeVisible();
    await expect(page.getByTestId('harvest-crates')).toHaveValue('3');
    expect(await rowsOf(page, 'job_harvest')).toHaveLength(before);      // the record is NOT left behind by the half-done save
  }
  await refuseWrite(page, undefined);
  await page.getByTestId('harvest-save').click();
  await expect(page.getByTestId('harvest-saved')).toBeVisible();
  const rows = await rowsOf<Record<string, unknown>>(page, 'job_harvest');
  expect(rows).toHaveLength(before + 1);                                 // exactly one
  expect(rows.filter((r) => r.crates_str === '3')).toHaveLength(1);    // and it holds what was typed
  const settings = await rowsOf<{ key: string; value: Record<string, { d: string }> }>(page, 'settings');
  const dest = settings.filter((s) => s.key.startsWith('harvest_dest:'));
  expect(dest).toHaveLength(1);
  expect(Object.values(dest[0].value).map((v) => v.d)).toEqual(['store']);
  const outbox = (await rowsOf<{ table: string }>(page, 'outbox')).filter((o) => o.table === 'job_harvest');
  expect(outbox).toHaveLength(before + 1);                               // one queued send per record, none for the refused tries
  await page.goto('about:blank'); expect(errors).toEqual([]);
});

// hata-143b (2): the worker's «Έγινε» keeps the action on the phone first (settings «held_action:<id>»). A refusal used to clear the form (open, note) BEFORE the write and end silently; now the note stays, the form stays open, it says so, and the next tap holds it.
test('worker confirm: a refused hold keeps the typed note and the open form, says so, writes nothing; the next tap holds the job', async ({ page }) => {
  await page.addInitScript(REFUSE_WRITE);
  const errors = await iphone(page);
  await page.getByTestId('empty-state').locator('button').nth(1).click();
  await expect(page.getByTestId('today-counts')).toBeVisible();
  await page.evaluate(() => new Promise<void>((done) => { const r = indexedDB.open('aloni'); r.onsuccess = () => { const tx = r.result.transaction(['job_spray'], 'readwrite'); tx.objectStore('job_spray').clear(); tx.oncomplete = () => done(); }; }));
  await page.locator('nav.tabs [data-tab="more"]').click();
  await page.getByTestId('open-worker-view').click();
  const jobs = page.getByTestId('worker-job');
  await expect(jobs).toHaveCount(2);
  await jobs.first().getByTestId('job-done').click();
  await page.getByTestId('worker-start').fill(await athensInput(page, -3_600_000));
  await page.getByTestId('worker-note').fill('wind picked up');
  await refuseWrite(page, { store: 'settings', keyPrefix: 'held_action:' });
  await page.getByTestId('job-confirm').click();
  await expect(page.getByTestId('save-failed')).toBeVisible();
  await expect(page.getByTestId('worker-note')).toHaveValue('wind picked up');
  await expect(jobs).toHaveCount(2);
  const held = async () => (await rowsOf<{ key: string }>(page, 'settings')).filter((s) => s.key.startsWith('held_action:')).length;
  expect(await held()).toBe(0);
  expect(await rowsOf(page, 'job_spray')).toHaveLength(0);
  await refuseWrite(page, undefined);
  await page.getByTestId('job-confirm').click();
  await expect(jobs).toHaveCount(1);
  expect(await held()).toBe(1);
  await page.goto('about:blank'); expect(errors).toEqual([]);
});

// hata-143b (3): the refused-write specs that were missing. A label use (the dose, PHI, REI the owner typed from the label) and its agronomist sign-off are legal records: a refusal keeps what was typed, says so, writes nothing.
const inputs = (page: Page) => page.locator('main input.input');
test('label use + sign-off: a refused write keeps the typed label values / name, says so and writes nothing; the next tap saves', async ({ page }) => {
  await page.addInitScript(REFUSE_WRITE);
  const errors = await iphone(page);
  await goTab(page, 'stock');
  await page.getByTestId('empty-state').locator('button').click();
  await inputs(page).nth(0).fill('Kocide 2000');
  await page.getByRole('button', { name: 'Μυκητοκτόνο' }).click();
  await page.getByRole('button', { name: 'Κιλά (kg)' }).click();
  await page.getByTestId('product-save').click();
  await page.getByTestId('labeluse-open').click();
  await page.getByTestId('labeluse-add').click();
  await page.getByRole('button', { name: 'Σπανάκι' }).click(); await page.getByRole('button', { name: 'Μία δόση' }).click();
  await page.getByRole('button', { name: 'ml/στρ.', exact: true }).click();
  await inputs(page).nth(0).fill('0,025'); await inputs(page).nth(1).fill('7'); await inputs(page).nth(2).fill('24'); await inputs(page).nth(3).fill('3');
  await refuseWrite(page, { store: 'label_uses' });
  await page.getByTestId('labeluse-save').click();
  await expect(page.getByTestId('save-failed')).toBeVisible();
  await expect(inputs(page).nth(0)).toHaveValue('0,025');
  await expect(inputs(page).nth(1)).toHaveValue('7');
  expect(await rowsOf(page, 'label_uses')).toHaveLength(0);
  await refuseWrite(page, undefined);
  await page.getByTestId('labeluse-save').click();
  await expect(page.getByTestId('labeluse-save')).toBeHidden();
  expect(await rowsOf(page, 'label_uses')).toHaveLength(1);
  // the sign-off is a put of the same row, with the signature
  await page.getByTestId('signoff-open').click();
  await page.locator('input.input').nth(0).fill('Test Agronomist');
  await refuseWrite(page, { store: 'label_uses' });
  await page.getByTestId('signoff-save').click();
  await expect(page.getByTestId('save-failed')).toBeVisible();
  await expect(page.locator('input.input').nth(0)).toHaveValue('Test Agronomist');
  expect((await rowsOf<Record<string, unknown>>(page, 'label_uses'))[0].sign_off).toBeFalsy();
  await refuseWrite(page, undefined);
  await page.getByTestId('signoff-save').click();
  await expect(page.getByTestId('signoff-form')).toHaveCount(0);
  expect((await rowsOf<Record<string, unknown>>(page, 'label_uses'))[0].sign_off).toBeTruthy();
  await page.goto('about:blank'); expect(errors).toEqual([]);
});

test('harvest pace clear: a refused write keeps the estimate on the card and says so; the next tap removes it', async ({ page }) => {
  await page.addInitScript(REFUSE_WRITE);
  await page.clock.setFixedTime(new Date('2026-11-23T10:00:00Z'));
  const errors = await iphone(page);
  await page.getByTestId('empty-state').locator('button').nth(1).click();
  await expect(page.getByTestId('today-counts')).toBeVisible();
  await page.locator('nav.tabs [data-tab="crops"]').click();
  await page.getByTestId('crop-open').filter({ hasText: 'Σπανάκι' }).click();
  await page.getByTestId('crop-history').locator('summary').click();
  await page.getByTestId('pace-edit').click();
  await page.getByTestId('pace-crates').fill('54');
  await page.getByTestId('pace-end').fill('2026-12-11');
  await page.getByTestId('pace-save').click();
  await expect(page.getByTestId('pace-left')).toBeVisible();
  await page.getByTestId('pace-edit').click();
  await refuseWrite(page, { store: 'settings', keyPrefix: 'harvest_plan:' });
  await page.getByTestId('pace-clear').click();
  await expect(page.getByTestId('save-failed')).toBeVisible();
  await expect(page.getByTestId('pace-left')).toHaveText('Υπολείπονται 54 κλούβες σε 18 ημέρες');   // the estimate was NOT removed on screen
  await refuseWrite(page, undefined);
  await page.getByTestId('pace-clear').click();
  await expect(page.getByTestId('pace-left')).toHaveCount(0);
  await page.goto('about:blank'); expect(errors).toEqual([]);
});
