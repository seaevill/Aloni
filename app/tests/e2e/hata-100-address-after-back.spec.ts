import { expect, test } from '@playwright/test';
import { iphone } from './helpers/iphone';
import { openSettings } from './helpers/tabs';
import { fixClock } from './helpers/clock';
import { loadDemoAndSettle } from './helpers/demo';

// hata-100 (the flake of today-b-preview «B with many unknown waits»): a screen that leaves by a tab tap hands its history entry back with history.back(). That traversal lands later, on the entry that was UNDER the screen,
// and that entry still carries the address of the moment the screen opened («#/own/more»). When the landing came after the effect that writes the address, the address stayed on the old farm and tab, and a reload came back on «Άλλα» of the real farm.
// The browser's traversal is slow here on purpose (400 ms), so the bad order is certain instead of a one-in-a-hundred race.
test.use({ viewport: { width: 375, height: 812 } });

test('hata-100: after the Back of a leaving screen lands, the address still names the farm and the tab that are open', async ({ page }) => {
  await fixClock(page);
  await page.addInitScript(() => {
    const w = window as unknown as { __pops: number };
    w.__pops = 0;
    window.addEventListener('popstate', () => { w.__pops += 1; });
    const back = history.back.bind(history);
    history.back = () => { setTimeout(back, 400); };
  });
  await iphone(page);
  await openSettings(page);          // the settings screen pushes its own entry, addressed «#/own/more»
  await loadDemoAndSettle(page, 'demo-season-load');      // ev-48: a finished load opens Σήμερα by itself, so the screen leaves right here: its entry is handed back with the slow history.back() (it used to need a tap on «Σήμερα»)
  await expect(page.getByTestId('demo-banner')).toBeVisible();
  await expect(page).toHaveURL(/#\/demo\/today$/);
  await page.waitForFunction(() => (window as unknown as { __pops: number }).__pops >= 1);      // the traversal has landed on the entry under the screen
  await expect(page, 'the address follows the app after the traversal, not the entry it landed on').toHaveURL(/#\/demo\/today$/);
  await page.reload();
  await expect(page.getByTestId('demo-banner')).toBeVisible();
  await expect(page.locator('nav.tabs [data-tab="today"]')).toHaveAttribute('aria-current', 'page');      // a reload comes back on Σήμερα of the Demo farm
});
