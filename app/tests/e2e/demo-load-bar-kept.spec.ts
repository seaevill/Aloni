import { expect, test } from '@playwright/test';
import { iphone } from './helpers/iphone';
import { openSettings } from './helpers/tabs';

// hata-48 (2): loading the Demo never rebuilds the bottom bar and never swallows a tap made while it loads. The bar and its buttons stay the SAME elements (probe, 2026-12-03: 0–500 ms after the press,
// both Demo buttons), the tapped tab opens at once, and the load finishes on that tab with the farm switched to the Demo. If App ever re-keys the bar on the farm switch, this fails.
for (const button of ['demo-load', 'demo-season-load'] as const) {
  test(`${button}: a bottom-bar tap made right after the press opens its tab and the bar is not rebuilt`, async ({ page }) => {
    const errors = await iphone(page);
    await openSettings(page);
    await page.evaluate(() => {
      const nav = document.querySelector('nav.tabs');
      (window as unknown as { __bar: unknown[] }).__bar = [nav, nav?.querySelector('[data-tab="crops"]')];
    });
    await page.getByTestId(button).click();
    await page.locator('nav.tabs [data-tab="crops"]').click();                       // no wait: the tap lands while the Demo is still loading
    await expect(page.locator('nav.tabs [data-tab="crops"]')).toHaveAttribute('aria-current', 'page');
    await expect(page.getByTestId('demo-banner')).toBeVisible();                     // the load finished: the Demo farm is open, on the tab that was tapped
    await expect(page.locator('nav.tabs [data-tab="crops"]')).toHaveAttribute('aria-current', 'page');
    const same = await page.evaluate(() => {
      const kept = (window as unknown as { __bar: unknown[] }).__bar;
      return kept[0] === document.querySelector('nav.tabs') && kept[1] === document.querySelector('nav.tabs [data-tab="crops"]');
    });
    expect(same).toBe(true);
    expect(errors).toEqual([]);
  });
}
