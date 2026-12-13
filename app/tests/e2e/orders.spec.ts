import { expect, test } from '@playwright/test';
import { athensDateTime, TEST_NOW } from '../helpers/clock';
import { fixClock } from './helpers/clock';
import { iphone } from './helpers/iphone';
import { openOrders } from './helpers/tabs';

const file = (data: object, app = 'klouves') => ({ name: 'klouves-backup.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify({ app, at: TEST_NOW, data })) });
const today = athensDateTime(Date.parse(TEST_NOW)).slice(0, 10);

test('Κλούβες backup: loaded by hand, crates per crop this week, an unknown product is not counted, a wrong file is refused', async ({ page }) => {
  await fixClock(page);
  const errors = await iphone(page);
  await page.locator('nav.tabs [data-tab="more"]').click();
  await openOrders(page, 'klouves');
  await expect(page.getByTestId('orders-empty')).toBeVisible();
  await page.getByTestId('orders-file').setInputFiles(file({}, 'other'));
  await expect(page.getByTestId('orders-bad')).toBeVisible();
  const cfg = { products: [{ id: 'p1', name: 'Σπανάκι' }, { id: 'p2', name: 'Κάτι άγνωστο' }], clients: [] };
  await page.getByTestId('orders-file').setInputFiles(file({ 'klv.db.cfg': cfg, [`klv.db.day.${today}`]: { orders: { c1: { p1: 2.5, p2: 3 }, c2: { p1: 0.25 }, c3: { p1: 0.3 } } } }));
  await expect(page.getByTestId('orders-bad')).toHaveCount(0);
  await expect(page.getByTestId('orders-spinach-week')).toContainText('2¾');
  await expect(page.getByTestId('orders-skipped')).toBeVisible();
  await expect(page.getByTestId('orders-unmapped')).toBeVisible();
  await expect(page.getByTestId('orders-spinach-free')).toBeVisible();
  await page.getByTestId('orders-map').locator('summary').click();           // the matching is folded away
  await page.getByTestId('orders-map-p2').selectOption('rocket');           // the owner maps it by hand
  await expect(page.getByTestId('orders-rocket-week')).toContainText('3');
  await page.reload();
  await page.locator('nav.tabs [data-tab="more"]').click();
  await openOrders(page, 'klouves');
  await expect(page.getByTestId('orders-rocket-week')).toContainText('3');   // kept on the phone
  expect(errors).toEqual([]);
});

test('hata-20: on a Monday last week is counted only up to its Monday, never the whole week', async ({ page }) => {
  await fixClock(page, '2026-11-23T10:30:00Z');
  const errors = await iphone(page);
  await page.locator('nav.tabs [data-tab="more"]').click();
  await openOrders(page, 'klouves');
  const cfg = { products: [{ id: 'p1', name: 'Σπανάκι' }], clients: [] };
  await page.getByTestId('orders-file').setInputFiles(file({ 'klv.db.cfg': cfg, 'klv.db.day.2026-11-23': { orders: { c1: { p1: 4 } } }, 'klv.db.day.2026-11-16': { orders: { c1: { p1: 5 } } }, 'klv.db.day.2026-11-22': { orders: { c1: { p1: 100 } } } }));
  await expect(page.getByTestId('orders-spinach-week')).toContainText('Αυτή την εβδομάδα: 4 κλούβες · προηγούμενη: 5');
  expect(errors).toEqual([]);
});
