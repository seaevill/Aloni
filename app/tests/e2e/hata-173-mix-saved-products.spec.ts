import { expect, test, type Page } from '@playwright/test';
import { setup, spray } from './helpers/farm';
import { iphone } from './helpers/iphone';
import { REFUSE_WRITE, refuseWrite, rowsOf } from './helpers/refuse-write';
import { goTab } from './helpers/tabs';

// hata-173: after a tank-mix save the form waits for the next product. Leaving it then (not saving the second product, or its save refused) showed only «Ο ψεκασμός καταγράφηκε.»: the second product could pass for saved. The line now names what is on file.

const FIRST = 'Kocide 2000';
const SECOND = 'Thiovit';

async function ready(page: Page): Promise<void> {
  await iphone(page);
  await setup(page, true);
  await goTab(page, 'stock');
  await page.getByTestId('product-add').click();
  await page.locator('main input.input').nth(0).fill(SECOND);
  await page.getByRole('button', { name: 'Μυκητοκτόνο' }).click(); await page.getByRole('button', { name: 'Κιλά (kg)' }).click();
  await page.getByTestId('product-save').click();
  await expect(page.getByTestId('product-save')).toHaveCount(0);
  await goTab(page, 'today');
  await spray(page);
}
async function mixSaved(page: Page): Promise<void> {
  await page.getByTestId('spray-save-mix').click();
  await expect(page.getByTestId('spray-mix-note')).toBeVisible();
}
/** The second product of the mix is chosen and its dose typed, not yet saved. */
async function fillSecond(page: Page): Promise<void> {
  await page.getByRole('button', { name: SECOND }).click();
  await page.getByTestId('spray-dose').fill('0,5');
  await page.getByTestId('spray-units').getByRole('button', { name: 'ml/στρ.', exact: true }).click();
}

for (const [name, leave] of [
  ['its Back', (page: Page) => page.getByTestId('spray-back').click()],
  ['«Ακύρωση»', (page: Page) => page.getByRole('button', { name: 'Ακύρωση', exact: true }).click()],
] as const) {
  test(`a filled second product left by ${name}: Today names only the product on file`, async ({ page }) => {
    await ready(page);
    await mixSaved(page);
    await fillSecond(page);
    await leave(page);
    await expect(page.getByTestId('spray-saved')).toBeVisible();
    await expect(page.getByTestId('spray-saved-products')).toHaveText(FIRST);
  });
}

test('the second save refused, then the form left: Today names only the product on file', async ({ page }) => {
  await page.addInitScript(REFUSE_WRITE);
  await ready(page);
  await mixSaved(page);
  await fillSecond(page);
  await refuseWrite(page, { store: 'job_spray' });
  await page.getByTestId('spray-save').click();
  await expect(page.getByTestId('save-failed')).toBeVisible();
  expect(await rowsOf(page, 'job_spray')).toHaveLength(1);
  await page.getByTestId('spray-back').click();
  await expect(page.getByTestId('spray-saved-products')).toHaveText(FIRST);
});

test('escape try: a finished mix shows the plain line, no product names', async ({ page }) => {
  await ready(page);
  await mixSaved(page);
  await fillSecond(page);
  await page.getByTestId('spray-save').click();
  await expect(page.getByTestId('spray-saved')).toBeVisible();
  await expect(page.getByTestId('spray-saved-products')).toHaveCount(0);
});

test('escape try: the names of an abandoned mix never stay for the next spraying', async ({ page }) => {
  await ready(page);
  await mixSaved(page);
  await page.getByTestId('spray-back').click();
  await expect(page.getByTestId('spray-saved-products')).toHaveText(FIRST);
  await page.getByTestId('spray-open').click();
  await page.getByTestId('spray-back').click();
  await expect(page.getByTestId('spray-open')).toBeVisible();
  await expect(page.getByTestId('spray-saved-products')).toHaveCount(0);
});

// hata-176: the names are part of the announcement, not a silent line under it: they sit in the same status region as «spraying recorded».
test('the names on file are announced with «recorded», in the one status region', async ({ page }) => {
  await ready(page);
  await mixSaved(page);
  await page.getByTestId('spray-back').click();
  const said = page.getByRole('status').filter({ hasText: 'Ο ψεκασμός καταγράφηκε.' });
  await expect(said).toHaveCount(1);
  await expect(said).toContainText('Ο ψεκασμός καταγράφηκε.');
  await expect(said).toContainText(FIRST);
});
