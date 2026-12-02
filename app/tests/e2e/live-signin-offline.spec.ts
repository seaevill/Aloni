import { expect, test } from '@playwright/test';
import { iphone } from './helpers/iphone';
import { openSettings } from './helpers/tabs';

// hata-85: the sign-in card is a lazy chunk (hata-74). lazy-screens-offline.spec.ts runs on the real build, where sign-in is OFF and the card is never drawn, so the proof for THIS card needs the e2e build.
// Same hard case as there (DECISIONS 2026-11-22): the first session, no service worker (the live project blocks it), the signal lost after the first screens have loaded.
test('first session, then no signal: the sign-in card (kept out of the first load) still opens', async ({ page, context }) => {
  const errors = await iphone(page);
  await page.locator('nav.tabs [data-tab="more"]').click();
  await expect(page.getByTestId('more-menu')).toBeVisible();
  await page.waitForLoadState('networkidle');      // the warm-up imports have finished while online
  await context.setOffline(true);
  await openSettings(page);
  await expect(page.getByTestId('lazy-screen-failed')).toHaveCount(0);
  await expect(page.getByTestId('lazy-screen-loading')).toHaveCount(0);
  await expect(page.getByTestId('sign-in')).toBeVisible();
  await expect(page.getByTestId('signin-send')).toBeVisible();
  await context.setOffline(false);
  expect(errors.filter((e) => !e.includes('icon-192'))).toEqual([]);
});
