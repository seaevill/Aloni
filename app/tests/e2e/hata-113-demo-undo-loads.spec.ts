import { expect, test } from '@playwright/test';
import { iphone } from './helpers/iphone';
import { goTab, openSettings } from './helpers/tabs';
import { settleHistory } from './helpers/sheet';
import { fixClock } from './helpers/clock';
import { loadDemoAndSettle } from './helpers/demo';

// hata-113 / hata-112: «Διαγραφή επίδειξης» → Σήμερα within 5 s → «Αναίρεση» on the global toast switches the farm Demo → real → Demo while Σήμερα stays mounted.
// A MutationObserver looks at EVERY change of the page (not only the settled one): a frame without the Demo ribbon (= the real farm) must never carry the Demo's loads line, not even the first frame after the switch.
test.use({ viewport: { width: 375, height: 812 } });

test('removing the Demo and undoing it from Σήμερα: the real farm\'s frames never draw the Demo\'s loads', async ({ page }) => {
  await fixClock(page);
  const errors = await iphone(page);
  // the real farm needs a planting, or its Σήμερα is the empty welcome and has no Κοπή block (so no loads line) to look at
  const inputs = page.locator('main input.input');
  await goTab(page, 'parcels');
  await page.getByTestId('empty-state').locator('button').click();
  await inputs.nth(0).fill('Κάτω Κάμπος'); await inputs.nth(1).fill('0,5');
  await page.getByTestId('parcel-save').click();
  await expect(page.getByTestId('parcel-save')).toBeHidden();
  await settleHistory(page);
  await goTab(page, 'crops');
  await page.getByTestId('empty-state').locator('button').click();
  await page.getByRole('button', { name: 'Κάτω Κάμπος' }).click(); await page.getByRole('button', { name: 'Σπανάκι' }).click();
  await inputs.nth(0).fill('0,25');
  await page.getByTestId('planting-save').click();
  await expect(page.getByTestId('planting-save')).toBeHidden();
  await openSettings(page);
  await loadDemoAndSettle(page, 'demo-season-load');
  await expect(page.getByTestId('loads-line')).toBeVisible();      // the Demo does have loads: the line is what must not leak
  await openSettings(page);
  await page.evaluate(() => {
    const w = window as unknown as { __frames: { real: number; leaked: number; demo: number } };
    w.__frames = { real: 0, leaked: 0, demo: 0 };
    const look = (): void => {
      const demo = document.querySelector('[data-testid="demo-banner"]') !== null;
      const line = document.querySelector('[data-testid="loads-line"]') !== null;
      const today = document.querySelector('[data-testid="cut-today"]') !== null;
      if (demo) { w.__frames.demo += 1; return; }
      if (today) w.__frames.real += 1;
      if (line) w.__frames.leaked += 1;
    };
    new MutationObserver(look).observe(document.body, { subtree: true, childList: true, attributes: true, characterData: true });
  });
  await page.getByRole('button', { name: 'Διαγραφή επίδειξης' }).click();
  await expect(page.getByTestId('toast')).toBeVisible();
  await page.locator('nav.tabs [data-tab="today"]').click();       // inside the 5 s of the toast
  await expect(page.getByTestId('demo-banner')).toHaveCount(0);
  await expect(page.getByTestId('cut-today')).toBeVisible();
  await expect(page.getByTestId('tomorrow-noimport')).toBeVisible();   // the real farm has no import: its own line says so
  await expect(page.getByTestId('toast')).toBeVisible();
  await page.getByTestId('toast').getByRole('button', { name: 'Αναίρεση' }).click();
  await expect(page.getByTestId('demo-banner')).toBeVisible();
  await expect(page.getByTestId('loads-line')).toBeVisible();      // the Demo is back with its own loads
  const f = await page.evaluate(() => (window as unknown as { __frames: { real: number; leaked: number; demo: number } }).__frames);
  expect(f.real, 'the observer saw the real farm\'s Σήμερα').toBeGreaterThan(0);
  expect(f.leaked, 'frames of the real farm that drew the Demo\'s loads line').toBe(0);
  expect(errors).toEqual([]);
});
