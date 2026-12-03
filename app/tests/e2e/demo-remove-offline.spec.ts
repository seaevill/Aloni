import { expect, test } from '@playwright/test';
import { iphone } from './helpers/iphone';
import { loadDemoAndSettle } from './helpers/demo';
import { openSettings } from './helpers/tabs';

// perf: the Demo farm's code is a lazy chunk (src/db/demo-load.ts, warmed by warmLazyScreens() after the first screen). First session = the hard case: no service worker controls the page yet.
// Simulated with none at all: online once (load the Demo), warm-up done, then no signal, and «Διαγραφή επίδειξης» must still work.
// A GUARD, not a red test: the behaviour already works today; this keeps it so.
test.use({ serviceWorkers: 'block' });

test('first session, then no signal: the Demo farm can still be removed', async ({ page, context }) => {
  const errors = await iphone(page);
  await openSettings(page);
  await loadDemoAndSettle(page);
  await openSettings(page);                                      // ev-48: the load opens Σήμερα; «Διαγραφή επίδειξης» is on the settings page
  await page.waitForLoadState('networkidle');
  await context.setOffline(true);
  const remove = page.getByRole('button', { name: 'Διαγραφή επίδειξης' });
  await expect(remove).toBeVisible();
  await remove.click();
  await expect(remove).toHaveCount(0);
  await context.setOffline(false);
  expect(errors).toEqual([]);
});
