import { expect, test, type Page } from '@playwright/test';
import { iphone } from './helpers/iphone';
import { setup } from './helpers/farm';
import { goTab } from './helpers/tabs';

// hata-187b: the card shows 5 records, sorted by day only. Within one day the oldest entry came first, so a 6th record of the day was not shown, and a record brought back by «Αναίρεση» went to the hidden end.
test.use({ viewport: { width: 375, height: 667 }, serviceWorkers: 'block' });

async function sixOnOneDay(page: Page): Promise<string[]> {
  const errors = await iphone(page);
  await setup(page, true);
  await goTab(page, 'parcels');
  await page.getByTestId('parcel-open').first().click();
  const card = page.getByTestId('fieldwork');
  for (let n = 1; n <= 6; n++) {
    await card.getByTestId('work-add-fertilise').click();
    await card.getByTestId('work-nform').fill(`τύπος-${n}`);
    await card.getByTestId('work-save').click();
    await expect(card.getByTestId('work-form')).toHaveCount(0);
  }
  return errors;
}
const forms = async (page: Page): Promise<string[]> => (await page.getByTestId('fieldwork').getByTestId('work-item').allInnerTexts()).map((s) => /τύπος-\d/.exec(s)?.[0] ?? '?');

test('within one day the last entry is first, so what was just saved is on screen', async ({ page }) => {
  const errors = await sixOnOneDay(page);
  await expect.poll(() => forms(page)).toEqual([6, 5, 4, 3, 2].map((n) => `τύπος-${n}`));
  await page.goto('about:blank'); expect(errors).toEqual([]);
});

for (const at of [0, 4]) {
  test(`«Αναίρεση» brings back a record that stays on screen (shown row ${at + 1} of 6 of one day)`, async ({ page }) => {
    await sixOnOneDay(page);
    const card = page.getByTestId('fieldwork');
    await expect(card.getByTestId('work-item')).toHaveCount(5);
    const gone = (await forms(page))[at]!;
    await card.getByTestId('work-remove').nth(at).click();
    await expect.poll(() => forms(page)).not.toContain(gone);
    await page.getByTestId('toast').getByRole('button', { name: 'Αναίρεση' }).click();
    await expect.poll(() => forms(page)).toContain(gone);
  });
}
