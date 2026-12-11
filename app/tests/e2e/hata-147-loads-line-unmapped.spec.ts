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
  await openOrders(page, 'klouves');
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

// hata-147b (a): the sentence under the crops sat INSIDE the bold button, so it was bold too (no longer secondary) and, with no vertical padding in the row, the two-line card touched its top and bottom edge.
const lineStyle = (loc: ReturnType<Page['getByTestId']>) => loc.evaluate((el) => { const c = getComputedStyle(el); return { weight: c.fontWeight, color: c.color, size: c.fontSize }; });
/** Gap between the line's edges and the block of text inside it (the `.loads-text` box), in px. */
const gaps = (page: Page) => page.getByTestId('loads-line').evaluate((line) => {
  const l = line.getBoundingClientRect(); const t = line.querySelector('.loads-text')!.getBoundingClientRect();
  return { top: t.top - l.top, bottom: l.bottom - t.bottom, left: t.left - l.left, height: l.height };
});

test('mixed: the «not shown above» sentence reads as secondary text, the same as the other muted lines of Σήμερα (cut-empty: normal weight, muted colour, small size)', async ({ page }) => {
  const errors = await farmWithOrders(page, AFTERNOON, { '2026-11-21': { p1: 2, p2: 3 } });
  const sentence = page.getByTestId('loads-unmapped');
  await expect(sentence).toBeVisible();
  const ref = await lineStyle(page.getByTestId('cut-empty'));         // «Κάτω Κάμπος: Χωρίς φύτευση», a plain `p.muted` on the same screen
  expect(ref.weight).toBe('400');                                      // the reference itself is the normal weight (a guard against comparing bold with bold)
  expect(await lineStyle(sentence)).toEqual(ref);                      // weight, colour and size are all the muted line's
  const main = await lineStyle(page.getByTestId('loads-line'));
  expect(main.color, 'the sentence must be lighter than the crop line above it').not.toBe(ref.color);
  expect(errors).toEqual([]);
});

test('mixed: the line stays 56–72 px and does not squeeze its text: sides keep the single-line padding, top and bottom are not flush with the card edge', async ({ page }) => {
  const errors = await farmWithOrders(page, AFTERNOON, { '2026-11-21': { p1: 2, p2: 3 } });
  await expect(page.getByTestId('loads-unmapped')).toBeVisible();
  const mixed = await gaps(page);
  expect(mixed.height, `mixed line is ${mixed.height} px`).toBeGreaterThanOrEqual(56);
  expect(mixed.height, `mixed line is ${mixed.height} px`).toBeLessThanOrEqual(72);
  // the same screen with ONE line of text (every order unmapped; the import replaces the day) is the reference for the side padding
  await openOrders(page, 'klouves');
  await page.getByTestId('orders-file').setInputFiles(file({ 'klv.db.cfg': cfg, 'klv.db.day.2026-11-21': { orders: { c1: { p2: 3 } } } }));
  await page.locator('nav.tabs [data-tab="today"]').click();
  await expect(page.getByTestId('loads-line')).toHaveAttribute('data-state', 'unmapped');
  const single = await gaps(page);
  expect(single.height).toBe(56);
  expect(mixed.left, 'side padding of the mixed line').toBe(single.left);
  // two lines of text cannot be centred with the single line's 17 px (that would be 95 px, past the 72 limit); the floor is the 4 px the held-cut pill keeps (dl-1)
  expect(Math.min(mixed.top, mixed.bottom), `text is ${mixed.top} px from the top and ${mixed.bottom} px from the bottom of the card`).toBeGreaterThanOrEqual(4);
  expect(errors).toEqual([]);
});
