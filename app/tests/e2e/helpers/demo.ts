import { expect, type Page } from '@playwright/test';

/**
 * Presses «Φόρτωση επίδειξης» (or, with `button`, the season Demo «demo-season-load») (Άλλα → settings) and waits until the load has FINISHED. The load is asynchronous: the farm switches to the Demo, the data version bumps and the screens re-render
 * a few frames after the tap, in the middle of whatever the test does next. A bottom-bar tap that lands in that window gets its mouse-down on the tab but its mouse-up on a button of the
 * page underneath (the layout moved between the two events, WebKit), so the browser sends the click to their common ancestor and the tab never opens (hata-45: 10 of 240 runs, always the
 * first tap after the load). ev-48 (U24): a finished load opens Σήμερα of the Demo farm (Άλλα → settings is left), so the settled state the app exposes is Σήμερα open with the Demo ribbon, shown after the load has resolved.
 */
export async function loadDemoAndSettle(page: Page, button: 'demo-load' | 'demo-season-load' = 'demo-load'): Promise<void> {
  await page.getByTestId(button).click();
  await expect(page.locator('nav.tabs [data-tab="today"]')).toHaveAttribute('aria-current', 'page');
  await expect(page.getByTestId('demo-banner')).toBeVisible();
}
