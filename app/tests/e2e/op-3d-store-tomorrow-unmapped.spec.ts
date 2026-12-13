import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { TEST_NOW } from '../helpers/clock';
import { fixClock } from './helpers/clock';
import { iphone } from './helpers/iphone';
import { openOrders, showOrdersSection } from './helpers/tabs';

// op-3d (finding B4 of the op-3 analysis): Αποθήκη «Αύριο φεύγουν: n» was ONE number summed across crops that silently left out an order for a product with no crop link
// (5 shown while 10 more crates also leave tomorrow). hata-67: never a total across crops. hata-147: a product without a crop link is said as «not counted», never left out.
test.use({ viewport: { width: 375, height: 812 } });

const AFTERNOON = TEST_NOW;                     // 2026-11-20 12:30 in Athens: the line is about TOMORROW (2026-11-21)
const file = (data: object) => ({ name: 'klouves-backup.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify({ app: 'klouves', at: TEST_NOW, data })) });
const cfg = { products: [{ id: 'p1', name: 'Σπανάκι' }, { id: 'p2', name: 'Κάτι άγνωστο' }, { id: 'p4', name: 'Μαϊντανός' }], clients: [] };

async function farmWithOrders(page: Page, days: Record<string, Record<string, number>>): Promise<string[]> {
  await fixClock(page, AFTERNOON);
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
  await showOrdersSection(page, 'store');
  await expect(page.getByTestId('store-tomorrow')).toBeVisible();
  return errors;
}

test('B4: 5 crates of a crop + 10 of a product without a crop link -> the store line names the crop with ITS 5 and says the unlinked product is not counted (never «5» alone)', async ({ page }) => {
  const errors = await farmWithOrders(page, { '2026-11-21': { p1: 5, p2: 10 } });
  const line = page.getByTestId('store-stock');
  await expect(line.getByTestId('store-tomorrow')).toContainText('Αύριο φεύγουν: Σπανάκι 5');
  await expect(line.getByTestId('store-tomorrow')).not.toHaveText(/^Αύριο φεύγουν: 5\s*$/);
  await expect(line.getByTestId('store-tomorrow-unmapped')).toContainText('1 προϊόντα χωρίς αντιστοίχιση καλλιέργειας δεν εμφανίζονται παραπάνω.');
  await expect(line).not.toContainText('15');                                  // the unlinked 10 are never added to the 5 (and no total across crops)
  expect(errors).toEqual([]);
});

test('B4: every order for tomorrow is for a product without a crop link -> NOT «0»; it says those products are not counted', async ({ page }) => {
  const errors = await farmWithOrders(page, { '2026-11-21': { p2: 10 } });
  const line = page.getByTestId('store-stock');
  await expect(line.getByTestId('store-tomorrow')).toContainText('Δεν μετριέται: 1 είδη χωρίς αντιστοίχιση.');
  await expect(line.getByTestId('store-tomorrow')).not.toContainText(/: 0/);
  expect(errors).toEqual([]);
});

test('hata-67 escape: two crops are named each with its own count, never added together', async ({ page }) => {
  const errors = await farmWithOrders(page, { '2026-11-21': { p1: 5, p4: 3 } });
  const line = page.getByTestId('store-stock').getByTestId('store-tomorrow');
  await expect(line).toContainText('Μαϊντανός 3');
  await expect(line).toContainText('Σπανάκι 5');
  await expect(line).not.toContainText('8');
  await expect(page.getByTestId('store-tomorrow-unmapped')).toHaveCount(0);   // nothing unlinked: no note
  expect(errors).toEqual([]);
});

test('unchanged: no order at all for tomorrow (import loaded) still reads 0, unknown stays unknown', async ({ page }) => {
  const errors = await farmWithOrders(page, { '2026-11-22': { p1: 5, p2: 10 } });   // orders exist, but on ANOTHER day
  await expect(page.getByTestId('store-tomorrow')).toHaveText('Αύριο φεύγουν: 0');
  await expect(page.getByTestId('store-tomorrow-unmapped')).toHaveCount(0);
  expect(errors).toEqual([]);
});

for (const width of [375, 320]) {
  test(`the mixed line (crops + unlinked note) has no horizontal overflow at ${width} px and axe finds nothing serious`, async ({ page }) => {
    await page.setViewportSize({ width, height: 812 });
    const errors = await farmWithOrders(page, { '2026-11-21': { p1: 5, p4: 3, p2: 10 } });
    await expect(page.getByTestId('store-tomorrow-unmapped')).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0);
    const { violations } = await new AxeBuilder({ page }).analyze();
    expect(violations.filter(({ impact }) => impact === 'serious' || impact === 'critical').map(({ id }) => id)).toEqual([]);
    expect(errors).toEqual([]);
  });
}
