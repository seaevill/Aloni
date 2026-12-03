import { expect, test } from '@playwright/test';
import { iphone } from './helpers/iphone';
import { openSettings } from './helpers/tabs';
import { fixClock } from './helpers/clock';
import { openWho } from './helpers/who';
import { loadDemoAndSettle } from './helpers/demo';

// hata-56: the Demo season day at 12:30 has ONE spray done. The sentence, the «Αναλυτικά (N)» count and the list agree: one row for it (the closed job and its spray record are the same event).
test('season Demo 12:30: one spray done is «Αναλυτικά (1)» with a single row', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await fixClock(page);
  await iphone(page);
  await openSettings(page);
  await loadDemoAndSettle(page, 'demo-season-load');
  await expect(page.getByTestId('demo-banner')).toBeVisible();
  await page.locator('nav.tabs [data-tab="today"]').click();
  await expect(page.getByTestId('what-happened')).toContainText('Σήμερα έγινε 1 δουλειά');
  await openWho(page);
  await expect(page.getByTestId('today-who-more').locator('summary')).toContainText('Αναλυτικά (1)');
  await expect(page.getByTestId('today-who-more').locator('[data-testid="job-done-today"], [data-testid="today-done-row"]')).toHaveCount(1);
});
