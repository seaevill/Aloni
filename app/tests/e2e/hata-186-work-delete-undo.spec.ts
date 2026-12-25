import { expect, test, type Page } from '@playwright/test';
import { iphone } from './helpers/iphone';
import { setup } from './helpers/farm';
import { goTab } from './helpers/tabs';
import { rowsOf } from './helpers/refuse-write';

// hata-186: one tap on «Διαγραφή» removed a fertiliser / irrigation record with no question and no way back. The app's own rule is «undo instead of a confirm dialog»: the same 5 s «Αναίρεση» as everywhere else.
test.use({ viewport: { width: 375, height: 667 }, serviceWorkers: 'block' });

const stored = async (page: Page): Promise<unknown[]> => ((await rowsOf<{ key: string; value: unknown[] }>(page, 'settings')).find((r) => r.key.startsWith('field_work:'))?.value) ?? [];

async function oneRecord(page: Page): Promise<string[]> {
  const errors = await iphone(page);
  await setup(page, true);
  await goTab(page, 'parcels');
  await page.getByTestId('parcel-open').first().click();
  const card = page.getByTestId('fieldwork');
  await card.getByTestId('work-add-fertilise').click();
  await card.getByTestId('work-nform').fill('ουρία'); await card.getByTestId('work-nkg').fill('4,5');
  await card.getByTestId('work-save').click();
  await expect(card.getByTestId('work-item')).toHaveCount(1);
  return errors;
}

test('a mistaken «Διαγραφή» can be taken back: the same record returns, and a second tap on undo adds nothing', async ({ page }) => {
  const errors = await oneRecord(page);
  const card = page.getByTestId('fieldwork');
  const before = await stored(page);
  await card.getByTestId('work-remove').click();
  await expect(card.getByTestId('work-item')).toHaveCount(0);
  const toast = page.getByTestId('toast');
  await expect(toast).toContainText('Διαγράφηκε.');             // hata-187: says it WAS removed (not a command)
  await toast.getByRole('button', { name: 'Αναίρεση' }).dblclick();
  await expect(card.getByTestId('work-item')).toHaveCount(1);
  await expect(card.getByTestId('work-item')).toContainText('ουρία');
  expect(await stored(page)).toEqual(before);
  await page.goto('about:blank'); expect(errors).toEqual([]);
});

test('without the undo the record stays removed after the toast has gone', async ({ page }) => {
  await oneRecord(page);
  const card = page.getByTestId('fieldwork');
  await card.getByTestId('work-remove').click();
  await expect(page.getByTestId('toast')).toContainText('Διαγράφηκε.');
  await expect(page.getByTestId('toast')).toHaveCount(0, { timeout: 10_000 });
  await expect(card.getByTestId('work-item')).toHaveCount(0);
  expect(await stored(page)).toEqual([]);
});

test('the undo also reaches a field page that was left and opened again', async ({ page }) => {
  await oneRecord(page);
  const card = page.getByTestId('fieldwork');
  await card.getByTestId('work-remove').click();
  await goTab(page, 'today');
  await goTab(page, 'parcels');
  await page.getByTestId('parcel-open').first().click();
  await expect(card.getByTestId('work-item')).toHaveCount(0);
  await page.getByTestId('toast').getByRole('button', { name: 'Αναίρεση' }).click();
  await expect(card.getByTestId('work-item')).toHaveCount(1);
});
