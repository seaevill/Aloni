import { expect, test } from '@playwright/test';
import { iphone } from './helpers/iphone';
import { openOrders, openSettings, showOrdersSection } from './helpers/tabs';
import { loadDemoAndSettle } from './helpers/demo';

test.use({ viewport: { width: 375, height: 812 } });

// hata-86: the same order typed in Aloni (`own:`) and also present in the Κλούβες backup is counted twice. The app cannot know which is right, so the imported card says where it came from («από Κλούβες»); both numbers stay on screen.
test('same customer, day and crop typed here and imported: the imported card carries «από Κλούβες», nothing is dropped', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-11-26T10:00:00Z'));
  const errors = await iphone(page);
  await openSettings(page);
  await loadDemoAndSettle(page, 'demo-season-load');
  await openOrders(page, 'dispatch');
  await page.getByTestId('dispatch-tomorrow').click();
  const cards = page.getByTestId('dispatch-client').filter({ hasText: 'Πελάτης Α' });
  await expect(cards).toHaveCount(1);                                    // before the import: one card, no mark
  await expect(page.getByTestId('dispatch-twin')).toHaveCount(0);
  const day = '2026-11-27';   // the Demo's client id carries a GREEK capital Alpha: «own:season-Α»
  const data = { 'klv.db.cfg': { products: [{ id: 'sp', name: 'Σπανάκι' }], clients: [{ id: 'season-Α', name: 'Πελάτης Α' }] }, [`klv.db.day.${day}`]: { orders: { 'season-Α': { sp: 4 } } } };
  await showOrdersSection(page, 'klouves');
  await page.getByTestId('orders-file').setInputFiles({ name: 'k.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify({ app: 'klouves', at: '2026-11-26T10:00:00Z', data })) });
  await showOrdersSection(page, 'dispatch');
  await page.getByTestId('dispatch-tomorrow').click();
  await expect(cards).toHaveCount(2);                                    // typed here + imported: both are still shown
  await expect(page.getByTestId('dispatch-twin')).toHaveCount(1);
  await expect(cards.filter({ has: page.getByTestId('dispatch-twin') })).toContainText('Σπανάκι: 4');
  await expect(page.getByTestId('dispatch-twin')).toHaveText('από Κλούβες');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  expect(errors).toEqual([]);
});
