import { expect, test } from '@playwright/test';
import { iphone } from './helpers/iphone';
import { openCustomers, openSettings } from './helpers/tabs';
import { loadDemoAndSettle } from './helpers/demo';

test.use({ viewport: { width: 375, height: 812 } });

// hata-89: the client page wrote «Ρόκα · 2.5 κλούβες» (a dot) while the dispatch list writes «2½». One formatter (formatCrates) for every crate count: quarters as the farmer writes them, never rounded, never a dot in Greek.
test('season Demo: «Πελάτης Α» order lines write fractions like the dispatch list (½, no decimal dot)', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-11-26T10:00:00Z'));
  const errors = await iphone(page);
  await openSettings(page);
  await loadDemoAndSettle(page, 'demo-season-load');
  await expect(page.getByTestId('demo-banner')).toBeVisible();
  await openCustomers(page);
  await page.getByTestId('customer').filter({ hasText: 'Πελάτης Α' }).click();
  await expect.poll(() => page.getByTestId('customer-order').count()).toBeGreaterThan(20);
  const texts = await page.locator('[data-testid="customer-order"], [data-testid="customer-order-cancelled"]').allInnerTexts();
  expect(texts.length).toBeGreaterThan(20);
  expect(texts.filter((x) => /\d\.\d+ κλούβες/.test(x))).toEqual([]);          // no «2.5 κλούβες»
  expect(texts.filter((x) => /\d½ κλούβες|(^|\s)½ κλούβες/.test(x)).length).toBeGreaterThan(0);   // the seeded halves read «2½»
  expect(errors).toEqual([]);
});
