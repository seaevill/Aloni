import { expect, test } from '@playwright/test';
import { iphone } from './helpers/iphone';
import { fixClock } from './helpers/clock';

// T8b «Αύριο φεύγουν» on Σήμερα: tomorrow's orders (crop × crates) next to what is cut today; missing / covered / surplus said plainly. Information only.
test('the demo farm shows tomorrow\'s fictional orders with one status chip per crop; a real farm without an import says so', async ({ page }) => {
  await fixClock(page);                                                                      // dv-10: after 12:00 in Athens the board is about tomorrow
  await iphone(page);
  await page.getByTestId('empty-state').locator('button').nth(1).click();                    // the demo farm
  await expect(page.getByTestId('demo-banner')).toBeVisible();      // hata-115: the Demo load has finished (a farm switch closes an open sheet and rebuilds the screen)
  await page.getByTestId('loads-line').click();                                              // dv-10: the board is one tap behind the line in the Κοπή block
  const board = page.getByTestId('tomorrow');
  await expect(board).toBeVisible();
  await expect(page.getByTestId('sheet-loads').getByRole('heading', { name: 'Αύριο φεύγουν' })).toBeVisible();   // dv-10: the heading is the sheet's
  const rows = board.getByTestId('tomorrow-row');
  expect(await rows.count()).toBeGreaterThan(0);
  const first = rows.first();
  await expect(first.getByTestId('tomorrow-facts')).toContainText(/^Παραγγέλθηκαν [\d,½¼¾]+ · στην αποθήκη: .+ · σήμερα κόπηκαν [\d,½¼¾]+$/);   // hata-67: facts, no shortfall chip
  await expect(first.getByTestId('tomorrow-chip')).toHaveCount(0);
  await expect(first.getByTestId('tomorrow-supply')).toContainText('σε αναμονή');             // held plantings are shown apart and said not to count
  await expect(first.getByTestId('tomorrow-supply')).toContainText('δεν μετρούν');
});

test('a real farm with no Κλούβες import is told how to load it (nothing is invented)', async ({ page }) => {
  await iphone(page);
  await page.getByTestId('empty-state').locator('button').first().click();                   // «add a parcel» opens the form: back out to a real farm with one parcel
  await page.locator('main input.input').nth(0).fill('Κάτω Κάμπος'); await page.locator('main input.input').nth(1).fill('0,5');
  await page.getByTestId('parcel-save').click();
  await page.locator('nav.tabs [data-tab="today"]').click();
  await expect(page.getByTestId('tomorrow-noimport')).toBeVisible();
});
