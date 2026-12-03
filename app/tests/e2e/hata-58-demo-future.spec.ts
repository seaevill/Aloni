import { expect, test } from '@playwright/test';
import { iphone } from './helpers/iphone';
import { openSettings } from './helpers/tabs';
import { fixClock } from './helpers/clock';
import { openWho } from './helpers/who';
import { loadDemoAndSettle } from './helpers/demo';

// hata-58: with the clock at 07:00 Athens on Fri 20 Nov the season Demo must not show today's spray as already done at 09:00 (a future time shown as past): not in «Τι έγινε σήμερα», not in the bell.
test('season Demo 07:00: nothing is shown as done at 09:00', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await fixClock(page, '2026-11-20T05:00:00Z');
  await iphone(page);
  await openSettings(page);
  await loadDemoAndSettle(page, 'demo-season-load');
  await expect(page.getByTestId('demo-banner')).toBeVisible();
  await page.locator('nav.tabs [data-tab="today"]').click();
  await expect(page.getByTestId('what-happened')).toBeVisible();
  await openWho(page);
  await expect(page.getByTestId('today-who')).not.toContainText('09:00');
  await page.getByTestId('bell').click();
  await expect(page.getByTestId('sheet-notices')).toBeVisible();
  await expect(page.getByTestId('sheet-notices')).not.toContainText('09:00');
});
