import { expect, test, type Page } from '@playwright/test';
import { iphone } from './helpers/iphone';
import { setup } from './helpers/farm';
import { goTab } from './helpers/tabs';
import { REFUSE_WRITE, refuseWrite, rowsOf } from './helpers/refuse-write';

// hata-143k (part 1): the UNDO paths. A global «Αναίρεση» whose write is refused used to vanish: the toast had already closed and the rejection went nowhere, so the person believed something was undone when it was not.
// Now the same toast comes back with the existing «Κάτι πήγε στραβά. Δοκιμάστε ξανά.» and its «Αναίρεση» button; nothing is written; the next tap undoes exactly once. ParcelCut's own undo says it in the card.
// The refusal comes from the test side only (no app hook): ONLY puts/adds into the one store (or settings key) are refused; reads stay open. A resilience test is never retried.
test.describe.configure({ retries: 0 });
test.use({ viewport: { width: 375, height: 812 }, serviceWorkers: 'block' });

const SAID = 'Κάτι πήγε στραβά. Δοκιμάστε ξανά.';
const toast = (page: Page) => page.getByTestId('toast');
const undoBtn = (page: Page) => toast(page).getByRole('button', { name: 'Αναίρεση' });
async function leave(page: Page, errors: string[]): Promise<void> { await page.goto('about:blank'); expect(errors).toEqual([]); }
const liveRows = async (page: Page, store: string) => (await rowsOf<{ deleted_at?: unknown }>(page, store)).filter((r) => !r.deleted_at).length;

/** The undo toast is up. Refuse → tap «Αναίρεση» → the toast comes back saying so, with its button; `still` holds (nothing changed) → control: allow, tap again → `done` holds, exactly once. */
async function undoRefused(page: Page, spec: { store: string; keyPrefix?: string }, still: () => Promise<void>, done: () => Promise<void>): Promise<void> {
  await refuseWrite(page, spec);
  await undoBtn(page).click();
  await expect(page.getByTestId('toast-failed')).toHaveText(SAID);
  await expect(page.getByRole('alert').filter({ hasText: SAID })).toBeVisible();
  await expect(undoBtn(page)).toBeEnabled();
  await still();
  await refuseWrite(page, undefined);
  await undoBtn(page).click();
  await done();
  await expect(page.getByTestId('toast-failed')).toHaveCount(0);
}

test('planting: a refused undo of «Αρχειοθέτηση» says so and restores nothing; the next tap restores exactly once', async ({ page }) => {
  await page.addInitScript(REFUSE_WRITE);
  const errors = await iphone(page);
  await setup(page, false);
  await goTab(page, 'crops');
  await page.getByTestId('crop-open').first().click();
  const line = page.getByTestId('detail-planting');
  await expect(line).toHaveCount(1);
  await line.click();
  await page.getByTestId('planting').getByRole('button', { name: 'Αρχειοθέτηση' }).click();
  await expect(line).toHaveCount(0);
  expect(await liveRows(page, 'plantings')).toBe(0);
  await undoRefused(page, { store: 'plantings' }, async () => { await expect(line).toHaveCount(0); expect(await liveRows(page, 'plantings')).toBe(0); },
    async () => { await expect(line).toHaveCount(1); expect(await liveRows(page, 'plantings')).toBe(1); });
  await leave(page, errors);
});

test('parcel: a refused undo of «Αρχειοθέτηση» says so and restores nothing; the next tap restores exactly once', async ({ page }) => {
  await page.addInitScript(REFUSE_WRITE);
  const errors = await iphone(page);
  await setup(page, false);
  await goTab(page, 'parcels');
  const card = page.getByTestId('parcel-open');
  await page.getByTestId('parcel-archive').click();
  await expect(card).toHaveCount(0);
  await undoRefused(page, { store: 'parcels' }, async () => { await expect(card).toHaveCount(0); expect(await liveRows(page, 'parcels')).toBe(0); },
    async () => { await expect(card).toHaveCount(1); expect(await liveRows(page, 'parcels')).toBe(1); });
  await leave(page, errors);
});

test('product: a refused undo of «Αρχειοθέτηση» says so and restores nothing; the next tap restores exactly once', async ({ page }) => {
  await page.addInitScript(REFUSE_WRITE);
  const errors = await iphone(page);
  await setup(page, false);
  await goTab(page, 'stock');
  const card = page.getByTestId('product');
  await page.getByTestId('product-source-open').click();   // dv-17: the archive button is in the product sheet now
  await page.getByTestId('product-archive').click();
  await expect(card).toHaveCount(0);
  await undoRefused(page, { store: 'products' }, async () => { await expect(card).toHaveCount(0); expect(await liveRows(page, 'products')).toBe(0); },
    async () => { await expect(card).toHaveCount(1); expect(await liveRows(page, 'products')).toBe(1); });
  await leave(page, errors);
});

test('analysis (undo of a new save): a refused undo says so and archives nothing; the next tap archives exactly once', async ({ page }) => {
  await page.addInitScript(REFUSE_WRITE);
  const errors = await iphone(page);
  await setup(page, false);
  await goTab(page, 'parcels');
  await page.getByTestId('parcel-open').first().click();
  await page.getByTestId('analysis-open').click();
  await page.getByTestId('analysis-add-soil').click();
  await page.locator('input[type=date]').fill('2026-11-10');
  await page.getByTestId('analysis-save').click();
  const card = page.getByTestId('analysis');
  await expect(card).toHaveCount(1);
  await undoRefused(page, { store: 'soil_tests' }, async () => { await expect(card).toHaveCount(1); expect(await liveRows(page, 'soil_tests')).toBe(1); },
    async () => { await expect(card).toHaveCount(0); expect(await liveRows(page, 'soil_tests')).toBe(0); });
  await leave(page, errors);
});

test('repeating job: a refused restore says so and brings nothing back; the next tap restores the rule exactly once', async ({ page }) => {
  await page.addInitScript(REFUSE_WRITE);
  const errors = await iphone(page);
  await setup(page, false);
  await page.locator('nav.tabs [data-tab="today"]').click();
  await page.getByTestId('jobs-none').evaluate((el) => (el as HTMLElement).click());
  const rec = page.getByTestId('recurring');
  await rec.getByTestId('rec-add').click(); await rec.getByTestId('rec-title').fill('Έλεγχος χωραφιού'); await rec.getByTestId('rec-save').click();
  await expect(rec.getByTestId('rec-rule')).toHaveCount(1);
  await rec.getByTestId('rec-remove').click();
  await expect(rec.getByTestId('rec-rule')).toHaveCount(0);
  const rules = async () => ((await rowsOf<{ key: string; value: unknown[] }>(page, 'settings')).find((r) => r.key.startsWith('recurring:'))?.value ?? []).length;
  await undoRefused(page, { store: 'settings', keyPrefix: 'recurring:' }, async () => { await expect(rec.getByTestId('rec-rule')).toHaveCount(0); expect(await rules()).toBe(0); },
    async () => { await expect(rec.getByTestId('rec-rule')).toHaveCount(1); expect(await rules()).toBe(1); });
  await leave(page, errors);
});

test('Ταμείο: a refused undo of a cancel says so and adds NO row; the next tap adds exactly one restoring row (append-only, amount untouched)', async ({ page }) => {
  await page.addInitScript(REFUSE_WRITE);
  await page.clock.setFixedTime(new Date('2026-11-16T10:00:00Z'));
  const errors = await iphone(page);
  await page.getByTestId('empty-state').locator('button').nth(1).click();
  await expect(page.getByTestId('today-counts')).toBeVisible();
  await page.locator('nav.tabs [data-tab="more"]').click();
  await page.getByTestId('open-money').click();
  const net = page.getByTestId('money-total').locator('.ds-bignum-value');
  await expect(net).toHaveText('292,60 €');
  const rowCount = async () => ((await rowsOf<{ key: string; value: unknown[] }>(page, 'settings')).find((r) => r.key.startsWith('money:'))?.value ?? []).length;
  const rows0 = await rowCount();
  await page.getByTestId('money-entry').first().click();
  await page.getByTestId('money-cancel').click();
  await expect(net).not.toHaveText('292,60 €');
  const cancelled = await net.textContent();
  expect(await rowCount()).toBe(rows0 + 1);
  await undoRefused(page, { store: 'settings', keyPrefix: 'money:' }, async () => { await expect(net).toHaveText(cancelled!); expect(await rowCount()).toBe(rows0 + 1); },
    async () => { await expect(net).toHaveText('292,60 €'); expect(await rowCount()).toBe(rows0 + 2); });   // one voiding row + one restoring row; nothing deleted, nothing rounded
  await leave(page, errors);
});

test('parcel cut «cut-undo»: a refused undo says so in the card, the cut stays; the next tap removes it exactly once', async ({ page }) => {
  await page.addInitScript(REFUSE_WRITE);
  await page.clock.setFixedTime(new Date('2026-11-23T10:00:00Z'));
  const errors = await iphone(page);
  await page.getByTestId('empty-state').locator('button').nth(1).click();
  await expect(page.getByTestId('today-counts')).toBeVisible();
  await goTab(page, 'parcels'); await page.getByTestId('parcel-open').filter({ hasText: 'Νότιος Κάμπος' }).click();
  const cut = page.getByTestId('parcel-cut');
  await cut.getByTestId('cut-open').click();
  await cut.getByTestId('cut-method-hand').click(); await cut.getByTestId('cut-day').fill('2026-11-21');
  await cut.getByTestId('cut-save').click();
  await expect(cut.getByTestId('cut-last')).toContainText('21');
  const cuts = async () => ((await rowsOf<{ key: string; value: unknown[] }>(page, 'settings')).find((r) => r.key.startsWith('cuts:'))?.value ?? []).length;
  const had = await cuts();
  await refuseWrite(page, { store: 'settings', keyPrefix: 'cuts:' });
  await cut.getByTestId('cut-undo').click();
  await expect(cut.getByTestId('save-failed')).toHaveText(SAID);
  await expect(cut.getByTestId('cut-last')).toContainText('21');
  await expect(cut.getByTestId('cut-undo')).toBeEnabled();
  expect(await cuts()).toBe(had);
  await refuseWrite(page, undefined);
  await cut.getByTestId('cut-undo').click();
  await expect.poll(cuts).toBe(had - 1);
  await expect(cut.getByTestId('save-failed')).toHaveCount(0);
  await leave(page, errors);
});
