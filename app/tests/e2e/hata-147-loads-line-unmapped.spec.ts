import { expect, test, type Page } from '@playwright/test';
import { TEST_NOW } from '../helpers/clock';
import { fixClock } from './helpers/clock';
import { iphone } from './helpers/iphone';
import { openOrders } from './helpers/tabs';

// hata-147: the Σήμερα line («Για αύριο παραγγέλθηκαν: …») was built only from crops with a planting mapping. When every order of the day was for a product that is NOT linked to a crop, it read
// «Δεν υπάρχουν παραγγελίες για αύριο.» (data-state none) although orders existed; with a mix the unmapped ones were not mentioned at all (the note was only inside the board). The app must not say «no orders» when it does not know.
// hata-67 stays: no shortfall, no total on the line.
test.use({ viewport: { width: 375, height: 812 } });

const AFTERNOON = TEST_NOW;                     // 2026-11-20 12:30 in Athens: the line is about TOMORROW (2026-11-21)
const MORNING = '2026-11-20T08:00:00Z';         // 10:00 in Athens: the line is about TODAY (2026-11-20)
const file = (data: object) => ({ name: 'klouves-backup.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify({ app: 'klouves', at: TEST_NOW, data })) });
const cfg = { products: [{ id: 'p1', name: 'Σπανάκι' }, { id: 'p2', name: 'Κάτι άγνωστο' }, { id: 'p3', name: 'Άλλο άγνωστο' }], clients: [] };

/** A real farm (one parcel), the Κλούβες backup loaded by hand, then Σήμερα. */
async function farmWithOrders(page: Page, instant: string, days: Record<string, Record<string, number>>): Promise<string[]> {
  await fixClock(page, instant);
  const errors = await iphone(page);
  await page.getByTestId('empty-state').locator('button').first().click();
  await page.locator('main input.input').nth(0).fill('Κάτω Κάμπος'); await page.locator('main input.input').nth(1).fill('0,5');
  await page.getByTestId('parcel-save').click();
  await expect(page.getByTestId('parcel-save')).toBeHidden();
  await openOrders(page);
  const data: Record<string, unknown> = { 'klv.db.cfg': cfg };
  for (const [day, items] of Object.entries(days)) data[`klv.db.day.${day}`] = { orders: { c1: items } };
  await page.getByTestId('orders-file').setInputFiles(file(data));
  await expect(page.getByTestId('orders-bad')).toHaveCount(0);
  await page.locator('nav.tabs [data-tab="today"]').click();
  await expect(page.getByTestId('loads-line')).toBeVisible();
  return errors;
}

test('tomorrow: every order is for a product without a crop -> the line does NOT say «no orders»; it says those products are not counted', async ({ page }) => {
  const errors = await farmWithOrders(page, AFTERNOON, { '2026-11-21': { p2: 3, p3: 1 } });
  const line = page.getByTestId('loads-line');
  await expect(line).not.toContainText('Δεν υπάρχουν παραγγελίες');
  await expect(line).not.toHaveAttribute('data-state', 'none');
  await expect(line).toContainText('Δεν μετριέται: 2 είδη χωρίς αντιστοίχιση.');
  await expect(line).not.toContainText('Για αύριο παραγγέλθηκαν');            // nothing is named: no crop is known
  await expect(line).not.toContainText(/λείπουν|σύνολο/i);                     // hata-67: no shortfall, no total
  await line.click();                                                          // the board behind it says the same thing
  await expect(page.getByTestId('tomorrow-unmapped')).toContainText('2 προϊόντα');
  expect(errors).toEqual([]);
});

test('tomorrow: a mapped crop plus an unmapped product -> the line names the crop with ITS count and says how many products are not shown', async ({ page }) => {
  const errors = await farmWithOrders(page, AFTERNOON, { '2026-11-21': { p1: 2, p2: 3 } });
  const line = page.getByTestId('loads-line');
  await expect(line).toHaveAttribute('data-state', 'ordered');
  await expect(line).toContainText('Για αύριο παραγγέλθηκαν: Σπανάκι 2');
  await expect(line).toContainText('1 προϊόντα χωρίς αντιστοίχιση καλλιέργειας δεν εμφανίζονται παραπάνω.');
  await expect(line).not.toContainText('5');                                   // the unmapped 3 crates are never added to the crop's 2 (hata-67)
  expect(errors).toEqual([]);
});

test('today (before noon): every order is for a product without a crop -> not «no orders for today»', async ({ page }) => {
  const errors = await farmWithOrders(page, MORNING, { '2026-11-20': { p2: 3 } });
  const line = page.getByTestId('loads-line');
  await expect(line).not.toContainText('Δεν υπάρχουν παραγγελίες');
  await expect(line).not.toHaveAttribute('data-state', 'none');
  await expect(line).toContainText('Δεν μετριέται: 1 είδη χωρίς αντιστοίχιση.');
  expect(errors).toEqual([]);
});

test('escape attempt: unmapped orders on ANOTHER day (and none for the day shown) still read «no orders»; the new text never appears', async ({ page }) => {
  const errors = await farmWithOrders(page, AFTERNOON, { '2026-11-22': { p2: 3 } });
  const line = page.getByTestId('loads-line');
  await expect(line).toHaveAttribute('data-state', 'none');
  await expect(line).toContainText('Δεν υπάρχουν παραγγελίες για αύριο.');
  await expect(line).not.toContainText('χωρίς αντιστοίχιση');
  expect(errors).toEqual([]);
});
