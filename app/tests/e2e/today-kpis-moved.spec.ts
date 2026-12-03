import { expect, test, type Page } from '@playwright/test';
import { iphone } from './helpers/iphone';
import { goTab, openSettings } from './helpers/tabs';
import { fixClock } from './helpers/clock';
import { loadDemoAndSettle } from './helpers/demo';

// dv-6: the four KPI tiles and «Φυτεύσεις: N» leave Σήμερα. Nothing is lost: the field and crop counts sit in the header of the Χωράφια and Φυτά lists (each opens the same sheet as before),
// the 28-day crates sheet opens from the 7-day sheet, and the single «Χωράφια χωρίς αναμονή» tile is gone (the cut number and its sheet stay).
test.use({ viewport: { width: 375, height: 812 } });

async function seasonDemo(page: Page): Promise<void> {
  await fixClock(page);
  await iphone(page);
  await openSettings(page);
  await loadDemoAndSettle(page, 'demo-season-load');
  await expect(page.getByTestId('demo-banner')).toBeVisible();
  await page.locator('nav.tabs [data-tab="today"]').click();
  await expect(page.getByTestId('cut-today')).toBeVisible();
}

test('Σήμερα has no KPI tiles, no «Φυτεύσεις: N» line and not the words «Χωράφια χωρίς αναμονή»', async ({ page }) => {
  await seasonDemo(page);
  await expect(page.getByTestId('today-kpis')).toHaveCount(0);
  for (const id of ['kpi-parcels', 'kpi-crops', 'today-cut28', 'today-canharvest']) await expect(page.getByTestId(id), id).toHaveCount(0);
  await expect(page.locator('main')).not.toContainText('Χωράφια χωρίς αναμονή');
  await expect(page.locator('main')).not.toContainText('Φυτεύσεις:');
  await expect(page.getByTestId('today-cut7-big')).toHaveCount(0);           // dv-11: the 7-day number moved to Παραγγελίες (dv-11-orders-tab.spec.ts)
  await expect(page.getByTestId('num-cut')).toBeVisible();                   // and so does the cut number
});

test('the field count opens the fields sheet from the Χωράφια list; the crop and planting counts open from the Φυτά list (one tap after the tab)', async ({ page }) => {
  await seasonDemo(page);
  await goTab(page, 'parcels');
  await expect(page.getByTestId('kpi-parcels')).toContainText(/Χωράφια\s*7/);
  await page.getByTestId('kpi-parcels').click();
  await expect(page.getByTestId('sheet-parcels').locator('.ds-row')).toHaveCount(7);
  await page.getByTestId('sheet-close').click();
  await goTab(page, 'crops');
  await expect(page.getByTestId('plantings-count')).toContainText(/Φυτεύσεις: \d+/);
  await expect(page.getByTestId('kpi-crops')).toContainText(/Καλλιέργειες\s*\d+/);
  await page.getByTestId('kpi-crops').click();
  await expect(page.getByTestId('sheet-crops')).toBeVisible();
});

test('the 28-day crates sheet opens from the 7-day sheet, which opens from the 7-day number', async ({ page }) => {
  await seasonDemo(page);
  await page.locator('nav.tabs [data-tab="orders"]').click();
  await page.getByTestId('today-cut7-big').click();
  await expect(page.getByTestId('sheet-crates')).toBeVisible();
  await page.getByTestId('crates-28-open').click();
  await expect(page.getByTestId('sheet-crates')).toContainText('28 ημέρες');
  await expect.poll(() => page.evaluate(() => location.hash)).toMatch(/\/sheet\/crates\/28$/);
});
