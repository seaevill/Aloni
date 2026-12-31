import { expect, test } from '@playwright/test';
import { iphone } from './helpers/iphone';
import { holdSettings, releaseSettings } from './helpers/hold-settings';
import { openInfo } from './helpers/info';
import { settleLayout } from './helpers/settle';

// q-3i: the helper the tests use to reach the buttons at the bottom of «Πληροφορίες» must not hand the screen over while the controller's details are still being read (the buttons move when they arrive).
test('openInfo returns only after the late controller read has drawn the card above the buttons', async ({ page }) => {
  await iphone(page);
  await page.locator('nav.tabs [data-tab="more"]').click();
  await holdSettings(page);                                                  // the read waits, nothing is refused
  let returned = false;
  const opening = openInfo(page).then(() => { returned = true; });
  await expect(page.getByTestId('account-open')).toBeVisible();              // the early screen: the button is already there, in the wrong place
  await settleLayout(page, 'account-open');                                    // half a second in which nothing lets the helper go
  expect(returned, 'the helper is still waiting').toBe(false);
  await releaseSettings(page);
  await opening;
  await expect(page.getByTestId('info-controller')).toBeVisible();
});
