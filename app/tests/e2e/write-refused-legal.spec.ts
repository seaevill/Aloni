import { expect, test, type Page } from '@playwright/test';
import { iphone } from './helpers/iphone';
import { setup, spray, openHistory, closeHistory } from './helpers/farm';
import { goTab } from './helpers/tabs';
import { REFUSE_WRITE, refuseWrite, rowsOf } from './helpers/refuse-write';

// hata-143 (the legal records first): the phone's storage REFUSES the write of a spray, a correction, a waiting-period entry, a harvest, a stock receipt or an adjustment. Before the fix the button did nothing at all: an uncaught rejection,
// no message, so the owner could not tell «not saved» from «slow». Now the form stays open with everything that was typed, says so out loud (the existing «Κάτι πήγε στραβά. Δοκιμάστε ξανά.»), writes NOTHING, and saves normally on the next tap.
// Like hata-128..142 the refusal comes from the test side only (no app hook): ONLY puts/adds into the one table are refused; every read and every other write stays open. A resilience test is never retried.
test.describe.configure({ retries: 0 });
test.use({ viewport: { width: 375, height: 812 } });

const failed = (page: Page) => page.getByTestId('save-failed');
async function leave(page: Page, errors: string[]): Promise<void> { await page.goto('about:blank'); expect(errors).toEqual([]); }

test('spray: a refused write of job_spray says so, keeps the dose and the quantity, writes nothing; the next tap saves', async ({ page }) => {
  await page.addInitScript(REFUSE_WRITE);
  const errors = await iphone(page);
  await setup(page, false);
  await spray(page);
  await refuseWrite(page, { store: 'job_spray' });
  await page.getByTestId('spray-save').click();
  await expect(failed(page)).toBeVisible();
  await expect(page.getByTestId('spray-save')).toBeEnabled();
  await expect(page.getByTestId('spray-dose')).toHaveValue('0,025');
  await expect(page.getByTestId('spray-qty')).toHaveValue('0,25');
  expect(await rowsOf(page, 'job_spray')).toHaveLength(0);
  await refuseWrite(page, undefined);
  await page.getByTestId('spray-save').click();
  await expect(page.getByTestId('spray-save')).toHaveCount(0);
  expect(await rowsOf(page, 'job_spray')).toHaveLength(1);
  await leave(page, errors);
});

test('correction: a refused write keeps the corrected values and the reason, and writes neither the amending row nor the stock movement', async ({ page }) => {
  await page.addInitScript(REFUSE_WRITE);
  const errors = await iphone(page);
  await setup(page, true);
  await spray(page);
  await page.getByTestId('spray-save').click();
  await openHistory(page);
  await page.getByTestId('spray-correct-open').click();
  await page.getByTestId('corr-dose').fill('0,03');
  await page.getByTestId('corr-reason').fill('typed wrong');
  const moves = (await rowsOf(page, 'stock_movements')).length;
  await refuseWrite(page, { store: 'job_spray' });
  await page.getByTestId('corr-save').click();
  await expect(failed(page)).toBeVisible();
  await expect(page.getByTestId('corr-dose')).toHaveValue('0,03');
  await expect(page.getByTestId('corr-reason')).toHaveValue('typed wrong');
  expect(await rowsOf(page, 'job_spray')).toHaveLength(1);
  expect(await rowsOf(page, 'stock_movements')).toHaveLength(moves);
  await refuseWrite(page, undefined);
  await page.getByTestId('corr-save').click();
  await expect(page.getByTestId('corr-save')).toHaveCount(0);
  expect(await rowsOf(page, 'job_spray')).toHaveLength(2);
  await leave(page, errors);
});

test('waiting-period entry: a refused write keeps the days and the reason and adds no row', async ({ page }) => {
  await page.addInitScript(REFUSE_WRITE);
  const errors = await iphone(page);
  await setup(page, false);
  await spray(page);
  await page.getByTestId('spray-save').click();
  await openHistory(page);
  await page.getByTestId('wait-open').click();
  await page.getByTestId('wait-phi').fill('7'); await page.getByTestId('wait-rei').fill('24'); await page.getByTestId('wait-reason').fill('τιμές από την ετικέτα');
  await refuseWrite(page, { store: 'job_spray' });
  await page.getByTestId('wait-save').click();
  await expect(failed(page)).toBeVisible();
  await expect(page.getByTestId('wait-phi')).toHaveValue('7');
  await expect(page.getByTestId('wait-reason')).toHaveValue('τιμές από την ετικέτα');
  expect(await rowsOf(page, 'job_spray')).toHaveLength(1);
  await refuseWrite(page, undefined);
  await page.getByTestId('wait-save').click();
  await expect(page.getByTestId('wait-entry')).toHaveCount(0);
  expect(await rowsOf(page, 'job_spray')).toHaveLength(2);
  await leave(page, errors);
});

test('harvest: a refused write of job_harvest keeps the crates, says so, writes nothing; the next tap saves', async ({ page }) => {
  await page.addInitScript(REFUSE_WRITE);
  const errors = await iphone(page);
  await setup(page, true);
  await closeHistory(page);
  await page.getByTestId('harvest-open').click();
  await page.getByTestId('harvest-chip').filter({ hasText: 'Σπανάκι' }).first().click();
  for (let i = 0; i < 3; i += 1) await page.getByTestId('harvest-more').click();
  await page.getByTestId('harvest-cutby-option').first().click();
  await refuseWrite(page, { store: 'job_harvest' });
  await page.getByTestId('harvest-save').click();
  await expect(failed(page)).toBeVisible();
  await expect(page.getByTestId('harvest-crates')).toHaveValue('3');
  expect(await rowsOf(page, 'job_harvest')).toHaveLength(0);
  await refuseWrite(page, undefined);
  await page.getByTestId('harvest-save').click();
  await expect(page.getByTestId('harvest-saved')).toBeVisible();
  expect(await rowsOf(page, 'job_harvest')).toHaveLength(1);
  await leave(page, errors);
});

test('stock: a refused receipt writes neither the lot nor its first movement; a refused adjustment writes no movement; both keep what was typed', async ({ page }) => {
  await page.addInitScript(REFUSE_WRITE);
  const errors = await iphone(page);
  await setup(page, false);
  await goTab(page, 'stock');
  await page.getByTestId('stock-open').click();
  await page.getByTestId('receive-open').click();
  await page.getByTestId('receive-save').locator('xpath=ancestor::section').locator('input[type=date]').fill('2028-04-30');
  await page.locator('main input.input').nth(2).fill('2,5');
  await refuseWrite(page, { store: 'stock_lots' });
  await page.getByTestId('receive-save').click();
  await expect(failed(page)).toBeVisible();
  await expect(page.locator('main input.input').nth(2)).toHaveValue('2,5');
  expect(await rowsOf(page, 'stock_lots')).toHaveLength(1);                       // only the one from the set-up
  await refuseWrite(page, undefined);
  await page.getByTestId('receive-save').click();
  await expect(page.getByTestId('receive-save')).toHaveCount(0);
  expect(await rowsOf(page, 'stock_lots')).toHaveLength(2);
  const moves = (await rowsOf(page, 'stock_movements')).length;
  await page.getByTestId('lot').first().getByTestId('adjust-open').click();
  await page.getByRole('button', { name: 'Μείωση' }).click();
  await page.locator('main input.input').nth(0).fill('0,25');
  await page.locator('main input.input').nth(1).fill('έχυθηκε');
  await refuseWrite(page, { store: 'stock_movements' });
  await page.getByTestId('adjust-save').click();
  await expect(failed(page)).toBeVisible();
  await expect(page.locator('main input.input').nth(1)).toHaveValue('έχυθηκε');
  expect(await rowsOf(page, 'stock_movements')).toHaveLength(moves);
  await refuseWrite(page, undefined);
  await page.getByTestId('adjust-save').click();
  await expect(page.getByTestId('adjust-save')).toHaveCount(0);
  expect(await rowsOf(page, 'stock_movements')).toHaveLength(moves + 1);
  await leave(page, errors);
});
