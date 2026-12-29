import { expect, test } from '@playwright/test';
import { setup, spray } from './helpers/farm';
import { iphone } from './helpers/iphone';
import { goTab } from './helpers/tabs';

// hata-189: a field on a running re-entry period (REI) never says «no recorded waiting» on the «Χωράφια» list; its row says the re-entry line, as the crop page does (hata-50).
// How the case happens: the sprayed planting is archived afterwards. The harvest wait of the list is then drawn from the live plantings (none left to wait for), but the field was still sprayed.
const NEVER_FREE = 'δεν υπάρχει καταγεγραμμένη αναμονή';

for (const signed of [true, false]) {
  test(`a sprayed field whose planting was archived says the re-entry line on «Χωράφια» (${signed ? 'signed' : 'unsigned'} label)`, async ({ page }) => {
    await iphone(page);
    await setup(page, signed);
    await goTab(page, 'parcels');
    const line = page.getByTestId('parcel-wait');
    await expect(line).toContainText(NEVER_FREE);   // control: with no spraying there is no re-entry line, so the row is unchanged
    await goTab(page, 'today');
    await spray(page);
    await page.getByTestId('spray-save').click();
    await expect(page.getByTestId('rei-line').first()).toHaveAttribute('data-state', signed ? 'running' : 'unknown');
    await goTab(page, 'crops');
    await page.getByRole('button', { name: /Σπανάκι/ }).first().click();
    await page.getByTestId('detail-planting').click();
    await page.getByRole('button', { name: 'Αρχειοθέτηση' }).click();
    await expect(page.getByTestId('detail-planting')).toHaveCount(0);
    await goTab(page, 'parcels');
    await expect(page.getByTestId('parcel-open')).toHaveAttribute('data-wait', 'free');   // no live planting waits: exactly the row that used to claim «no recorded waiting»
    await expect(line).toContainText(signed ? /Επανείσοδος έως .+\d{2}:\d{2}/ : /Επανείσοδος: άγνωστο/);
    await expect(line).not.toContainText(NEVER_FREE);
  });
}
