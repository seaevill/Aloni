import { expect, test, type Page } from '@playwright/test';
import { iphone } from './helpers/iphone';
import { REFUSE_WRITE, refuseWrite } from './helpers/refuse-write';
import { openWorkerView } from './helpers/tabs';

// hata-143 (class c: the screen changed BEFORE the write): the water card (Kc, flow), the harvest pace and the worker's data notice. When the phone's storage refused the write, the card used to show the new value (or fold) as if saved,
// and on the next opening it was gone (or nothing was said at all). Now the value is shown only once it is written; on a refusal the form stays open with what was typed and says so (the existing «Κάτι πήγε στραβά. Δοκιμάστε ξανά.»).
// The refusal comes from the test side only (no app hook): only the puts of the one `settings` key; reads and every other write stay open. A resilience test is never retried.
test.describe.configure({ retries: 0 });
test.use({ viewport: { width: 375, height: 812 }, serviceWorkers: 'block' });

const NOW = new Date('2026-11-23T10:00:00Z');
async function demo(page: Page): Promise<string[]> {
  await page.addInitScript(REFUSE_WRITE);
  await page.clock.setFixedTime(NOW);
  const errors = await iphone(page);
  await page.getByTestId('empty-state').locator('button').nth(1).click();
  await expect(page.getByTestId('today-counts')).toBeVisible();
  return errors;
}
async function openWater(page: Page) {
  await page.locator('nav.tabs [data-tab="parcels"]').click();
  await page.getByTestId('parcel-open').first().click();
  const card = page.getByTestId('water-card');
  await card.locator('summary').click();
  return card;
}
async function leave(page: Page, errors: string[]): Promise<void> { await page.goto('about:blank'); expect(errors).toEqual([]); }

test('water card, Kc: a refused write keeps the form open with the typed value, says so, and the need does not change; after a reload nothing was stored', async ({ page }) => {
  const errors = await demo(page);
  let card = await openWater(page);
  const before = await card.getByTestId('water-need').first().innerText();
  await card.getByTestId('water-kc-edit').first().click();
  await card.getByTestId('water-kc').fill('0,7');
  await refuseWrite(page, { store: 'settings', keyPrefix: 'kc:' });
  await card.getByTestId('water-kc-save').click();
  await expect(card.getByTestId('water-kc')).toHaveValue('0,7');                     // the form is still open (on main it closed and showed the new need)
  await expect(card.getByTestId('water-need').first()).toHaveText(before);
  await expect(card.getByTestId('save-failed')).toBeVisible();
  await page.reload();
  card = await openWater(page);
  await expect(card.getByTestId('water-need').first()).toHaveText(before);          // nothing was stored: the screen never claimed it was
  await card.getByTestId('water-kc-edit').first().click();
  await card.getByTestId('water-kc').fill('0,7');
  await refuseWrite(page, undefined);
  await card.getByTestId('water-kc-save').click();
  await expect(card.getByTestId('water-kc')).toHaveCount(0);
  await expect(card.getByTestId('water-need').first()).not.toHaveText(before);
  await leave(page, errors);
});

test('water card, flow: a refused write keeps the form open, says so, and shows no hours; the next tap stores it', async ({ page }) => {
  const errors = await demo(page);
  const card = await openWater(page);
  await card.getByTestId('water-flow-edit').click();
  await card.getByTestId('water-flow').fill('3');
  await refuseWrite(page, { store: 'settings', keyPrefix: 'irrigation_flow:' });
  await card.getByTestId('water-flow-save').click();
  await expect(card.getByTestId('water-flow')).toHaveValue('3');
  await expect(card.getByTestId('water-hours').first()).toContainText('άγνωστο');   // on main the hours were drawn from the unwritten flow
  await expect(card.getByTestId('save-failed')).toBeVisible();
  await refuseWrite(page, undefined);
  await card.getByTestId('water-flow-save').click();
  await expect(card.getByTestId('water-hours').first()).toContainText('7,0 ώρες');
  await leave(page, errors);
});

test('harvest pace: a refused write shows no estimate, keeps the form and the typed numbers, says so; the next tap stores it', async ({ page }) => {
  const errors = await demo(page);
  await page.locator('nav.tabs [data-tab="crops"]').click();
  await page.getByTestId('crop-open').filter({ hasText: 'Σπανάκι' }).click();
  await page.getByTestId('crop-history').locator('summary').click();
  await page.getByTestId('pace-edit').click();
  await page.getByTestId('pace-crates').fill('54');
  await page.getByTestId('pace-end').fill('2026-12-11');
  await refuseWrite(page, { store: 'settings', keyPrefix: 'harvest_plan:' });
  await page.getByTestId('pace-save').click();
  await expect(page.getByTestId('pace-left')).toHaveCount(0);                         // on main the estimate was drawn at once, before the write
  await expect(page.getByTestId('pace-crates')).toHaveValue('54');
  await expect(page.getByTestId('pace-unknown')).toBeVisible();
  await expect(page.getByTestId('save-failed')).toBeVisible();
  await refuseWrite(page, undefined);
  await page.getByTestId('pace-save').click();
  await expect(page.getByTestId('pace-left')).toHaveText('Υπολείπονται 54 κλούβες σε 18 ημέρες');
  await leave(page, errors);
});

test('worker data notice: a refused «Κατάλαβα» says so and the card stays open (it was never confirmed); once the write works the card folds', async ({ page }) => {
  const errors = await demo(page);
  await page.locator('nav.tabs [data-tab="more"]').click();
  await openWorkerView(page);
  await expect(page.getByTestId('worker-data-ack')).toBeVisible();
  await refuseWrite(page, { store: 'settings', keyPrefix: 'notice_seen_at:' });
  await page.getByTestId('worker-data-ack').click();
  await expect(page.getByTestId('save-failed')).toBeVisible();
  await expect(page.getByTestId('worker-data')).toHaveAttribute('open', '');
  await expect(page.getByTestId('worker-data-ack')).toBeVisible();
  await refuseWrite(page, undefined);
  await page.getByTestId('worker-data-ack').click();
  await expect(page.getByTestId('worker-data-ack')).toHaveCount(0);
  await expect(page.getByTestId('save-failed')).toHaveCount(0);
  await leave(page, errors);
});
