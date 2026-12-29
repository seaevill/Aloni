import { expect, test, type Page } from '@playwright/test';
import { setup, spray } from './helpers/farm';
import { iphone } from './helpers/iphone';
import { goTab } from './helpers/tabs';

// hata-191: a row that waits, is only planned or whose wait is unknown says the field's re-entry line too (until now only a «free» row did). Set SHOTS=<prefix> to take the 375 px pictures.
// The line may wrap to more rows at 375 px but never spills out of its card.
const fits = async (page: Page, id: string) => expect(await page.getByTestId(id).first().evaluate((e) => e.scrollWidth <= e.clientWidth + 1 && e.getBoundingClientRect().right <= document.documentElement.clientWidth)).toBe(true);
const shot = async (page: Page, id: string, name: string) => { if (process.env.SHOTS) await page.getByTestId(id).first().locator('xpath=ancestor::div[contains(@class,"card")][1]').screenshot({ path: `${process.env.SHOTS}-${name}.png`, style: 'nav.tabs, .toast { visibility: hidden !important; }' }); };

async function addPlanned(page: Page): Promise<void> {
  await goTab(page, 'crops');
  await page.getByTestId('planting-add').click();
  await page.getByRole('button', { name: 'Κάτω Κάμπος' }).click(); await page.getByRole('button', { name: 'Ρόκα', exact: true }).click();
  await page.locator('main input.input').nth(0).fill('0,25');
  await page.getByRole('button', { name: 'Προγραμματισμένη' }).click();
  await page.getByTestId('planting-save').click();
  await expect(page.getByTestId('planting-save')).toBeHidden();
}
const openCrop = async (page: Page, name: RegExp) => { await goTab(page, 'today'); await goTab(page, 'crops'); await page.getByRole('button', { name }).first().click(); };

test('a waiting row and a planned row on a sprayed field say the re-entry line (375 px)', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 667 });
  await iphone(page);
  await setup(page, true);
  await spray(page);
  await page.getByTestId('spray-save').click();
  await expect(page.getByTestId('rei-line').first()).toHaveAttribute('data-state', 'running');
  await goTab(page, 'parcels');
  const line = page.getByTestId('parcel-wait');
  await expect(line).toContainText(/Κοπή από .+ · Επανείσοδος έως .+\d{2}:\d{2}/);   // running
  await fits(page, 'parcel-wait');
  await shot(page, 'parcel-wait', 'parcels-running');
  await addPlanned(page);
  await openCrop(page, /Ρόκα/);
  await expect(page.getByTestId('planting-wait')).toContainText(/Προγραμματισμένη · Επανείσοδος έως/);   // planned, on the crop page
  await fits(page, 'planting-wait');
  await shot(page, 'planting-wait', 'crop-planned');
  await openCrop(page, /Σπανάκι/);
  await page.getByTestId('detail-planting').click();
  await page.getByRole('button', { name: 'Αρχειοθέτηση' }).click();
  await expect(page.getByTestId('detail-planting')).toHaveCount(0);
  await goTab(page, 'parcels');
  await expect(page.getByTestId('parcel-open')).toHaveAttribute('data-wait', 'planned');   // only the planned planting is left, the field was still sprayed
  await expect(line).toContainText(/Προγραμματισμένη · Επανείσοδος έως/);
  await fits(page, 'parcel-wait');
  await shot(page, 'parcel-wait', 'parcels-planned');
});

test('an unknown row says the unknown re-entry line too and stays «άγνωστο»', async ({ page }) => {
  await iphone(page);
  await setup(page, false);
  await spray(page);
  await page.getByTestId('spray-save').click();
  await goTab(page, 'parcels');
  await expect(page.getByTestId('parcel-wait')).toContainText(/άγνωστο.*μπλοκαρισμένη\. Επανείσοδος: άγνωστο/);
  await openCrop(page, /Σπανάκι/);
  await expect(page.getByTestId('planting-wait')).toContainText(/άγνωστο.*μπλοκαρισμένη\. Επανείσοδος: άγνωστο/);
});
