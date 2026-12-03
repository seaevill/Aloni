import { expect, test } from '@playwright/test';
import { iphone } from './helpers/iphone';
import { openSettings, goTab } from './helpers/tabs';
import { fixClock } from './helpers/clock';
import { loadDemoAndSettle } from './helpers/demo';

// hata-77 (bekçi NIT on #916): since hata-50 a planting on a field with a running re-entry period (REI) is drawn in the held fold of Σήμερα with the REI sentence. Tapping that row opened the crop sheet,
// which does not say why the planting is not «free». It now opens the wait sheet («Αναμονή»), which also shows the field's re-entry line with its end. Display only: no gate changes.
test('season Demo: tapping a cut row held only by the field\'s re-entry opens the wait sheet with the re-entry end, not the crop sheet', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await fixClock(page);
  await iphone(page);
  await openSettings(page);
  await loadDemoAndSettle(page, 'demo-season-load');
  await expect(page.getByTestId('demo-banner')).toBeVisible();
  await goTab(page, 'today');
  await expect(page.getByTestId('cut-line').filter({ hasText: 'Επανείσοδος' }).first()).toBeAttached();
  const fold = page.getByTestId('cut-held-group');
  if (!(await fold.evaluate((e) => (e as HTMLDetailsElement).open))) await fold.locator('summary').click();
  const row = page.getByTestId('cut-held-group').getByTestId('cut').filter({ hasText: 'Κόλιανδρο' }).filter({ hasText: 'Πευκάκια' });
  await expect(row).toHaveCount(1);
  await expect(row).toContainText('Επανείσοδος');
  await row.evaluate((e) => e.scrollIntoView({ block: 'center' }));
  await row.click();
  const sheet = page.getByTestId('sheet-wait');
  await expect(sheet).toBeVisible();
  await expect(page.getByTestId('sheet-crop')).toHaveCount(0);
  await expect(sheet.getByTestId('sheet-rei')).toContainText(/Επανείσοδος έως .+\d{2}:\d{2}/);
  await expect(sheet).toContainText('Πευκάκια');
});
