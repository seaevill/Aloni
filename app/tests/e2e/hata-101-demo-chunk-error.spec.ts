import { expect, test } from '@playwright/test';
import { iphone } from './helpers/iphone';
import { openSettings } from './helpers/tabs';

// hata-101: the Demo farm's code is a lazy chunk (src/db/demo-load.ts). If it cannot be fetched (no signal in the first session, before the warm-up finished) the buttons must not fail in silence:
// the existing message «Κάτι πήγε στραβά. Δοκιμάστε ξανά.» (state.error) is shown and the button works again. The chunk is blocked from the very first request, so the warm-up fails too.
test.use({ serviceWorkers: 'block' });

test.beforeEach(async ({ page }) => {
  await page.route(/\/assets\/demo-load[^/]*\.js/, (route) => route.abort('failed'));
});

test('Settings: the Demo load says it failed, and the button works again', async ({ page }) => {
  await iphone(page);
  await openSettings(page);
  const load = page.getByTestId('demo-load');
  await load.click();
  await expect(page.getByTestId('demo-error')).toHaveText('Κάτι πήγε στραβά. Δοκιμάστε ξανά.');
  await expect(page.getByTestId('demo-banner')).toHaveCount(0);      // no Demo and no Σήμερα on a failure: the settings page stays
  await expect(load).toBeEnabled();
  await expect(page.getByTestId('demo-season-load')).toBeEnabled();
  // the retry is the same button; once the chunk can be fetched it works and the error goes
  await page.unroute(/\/assets\/demo-load[^/]*\.js/);
  await load.click();
  await expect(page.getByTestId('demo-banner')).toBeVisible();      // ev-48: a finished load opens Σήμερα of the Demo farm
  await expect(page.locator('nav.tabs [data-tab="today"]')).toHaveAttribute('aria-current', 'page');
  await expect(page.getByTestId('demo-error')).toHaveCount(0);
});

test('Today: the empty-state «Demo» button says it failed instead of nothing', async ({ page }) => {
  await iphone(page);
  await page.getByTestId('empty-second').click();
  await expect(page.getByTestId('demo-error')).toHaveText('Κάτι πήγε στραβά. Δοκιμάστε ξανά.');
  await expect(page.getByTestId('empty-second')).toBeEnabled();
});
