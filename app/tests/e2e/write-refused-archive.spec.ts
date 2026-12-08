import { expect, test, type Page } from '@playwright/test';
import { iphone } from './helpers/iphone';
import { setup } from './helpers/farm';
import { goTab } from './helpers/tabs';
import { REFUSE_WRITE, refuseWrite, rowsOf } from './helpers/refuse-write';

// hata-143e: the archive buttons (label use, product, parcel, analysis, worker). The screen does not change before the write, but a REFUSED write used to end as an uncaught rejection: no message, the card still there, and
// the person could not tell «not archived» from «slow». Now the card stays, says so (the existing «Κάτι πήγε στραβά. Δοκιμάστε ξανά.»), the row is NOT archived, and the next tap archives it exactly once.
// The refusal comes from the test side only (no app hook): ONLY puts/adds into the one object store are refused; reads stay open. A resilience test is never retried.
test.describe.configure({ retries: 0 });
test.use({ viewport: { width: 375, height: 812 } });

const failed = (page: Page) => page.getByTestId('save-failed');
const archivedCount = async (page: Page, store: string) => (await rowsOf<{ deleted_at?: unknown }>(page, store)).filter((r) => r.deleted_at).length;
async function leave(page: Page, errors: string[]): Promise<void> { await page.goto('about:blank'); expect(errors).toEqual([]); }

/** refuse → tap → message, row still live and visible → control: allow, tap → archived exactly once */
async function check(page: Page, store: string, archive: ReturnType<Page['getByTestId']>, card: ReturnType<Page['getByTestId']>): Promise<void> {
  const before = await archivedCount(page, store);
  await refuseWrite(page, { store });
  await archive.click();
  await expect(failed(page)).toBeVisible();
  await expect(card).toHaveCount(1);
  await expect(archive).toBeEnabled();
  expect(await archivedCount(page, store)).toBe(before);
  await refuseWrite(page, undefined);
  await archive.click();
  await expect(card).toHaveCount(0);
  expect(await archivedCount(page, store)).toBe(before + 1);
}

test('label use: a refused archive says so and archives nothing; the next tap archives exactly once', async ({ page }) => {
  await page.addInitScript(REFUSE_WRITE);
  const errors = await iphone(page);
  await setup(page, false);
  await goTab(page, 'stock');
  await page.getByTestId('labeluse-open').click();
  await check(page, 'label_uses', page.getByTestId('labeluse-archive'), page.getByTestId('labeluse'));
  await leave(page, errors);
});

test('product: a refused archive says so and archives nothing; the next tap archives exactly once', async ({ page }) => {
  await page.addInitScript(REFUSE_WRITE);
  const errors = await iphone(page);
  await setup(page, false);
  await goTab(page, 'stock');
  await page.getByTestId('product-source-open').click();   // dv-17: the archive button is in the product sheet now
  await check(page, 'products', page.getByTestId('product-archive'), page.getByTestId('product'));
  await leave(page, errors);
});

test('parcel: a refused archive says so and archives nothing; the next tap archives exactly once', async ({ page }) => {
  await page.addInitScript(REFUSE_WRITE);
  const errors = await iphone(page);
  await setup(page, false);
  await goTab(page, 'parcels');
  await check(page, 'parcels', page.getByTestId('parcel-archive'), page.getByTestId('parcel-open'));
  await leave(page, errors);
});

test('analysis: a refused archive says so and archives nothing; the next tap archives exactly once', async ({ page }) => {
  await page.addInitScript(REFUSE_WRITE);
  const errors = await iphone(page);
  await setup(page, false);
  await goTab(page, 'parcels');
  await page.getByTestId('parcel-open').first().click();
  await page.getByTestId('analysis-open').click();
  await page.getByTestId('analysis-add-soil').click();
  await page.locator('input[type=date]').fill('2026-11-10');
  await page.getByTestId('analysis-save').click();
  await expect(page.getByTestId('analysis')).toHaveCount(1);
  await check(page, 'soil_tests', page.getByTestId('analysis-archive'), page.getByTestId('analysis'));
  await leave(page, errors);
});

test('worker: a refused archive says so and archives nothing (the worker card is kept); the next tap archives exactly once', async ({ page }) => {
  await page.addInitScript(REFUSE_WRITE);
  const errors = await iphone(page);
  await setup(page, false);
  await goTab(page, 'more');
  await page.getByTestId('open-workers').click();
  await check(page, 'workers', page.getByTestId('worker-archive'), page.getByTestId('worker'));
  await leave(page, errors);
});
