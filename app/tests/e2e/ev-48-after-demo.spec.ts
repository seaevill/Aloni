import { expect, test } from '@playwright/test';
import { iphone } from './helpers/iphone';
import { openSettings } from './helpers/tabs';
import { settleHistory } from './helpers/sheet';

// ev-48 (U24): loading the Demo from Άλλα → settings opens Σήμερα of the Demo farm (the first-time farmer used to stay on a 3,700 px settings page with a small line). The address and the history stay consistent:
// the settings screen's entry is handed back (hata-44/hata-100), the address names the Demo's Σήμερα, a reload comes back there, and Back never returns to a settings page that is no longer open.
test.use({ viewport: { width: 375, height: 812 } });

for (const button of ['demo-load', 'demo-season-load'] as const) {
  test(`${button}: the finished load opens Σήμερα of the Demo farm; the address and the history entry follow`, async ({ page }) => {
    const errors = await iphone(page);
    await openSettings(page);
    await expect(page.getByTestId(button)).toBeVisible();
    expect(await page.evaluate(() => (history.state as { aloni?: number } | null)?.aloni), 'the settings screen holds a history entry').toBe(1);
    await page.getByTestId(button).click();
    await expect(page.locator('nav.tabs [data-tab="today"]')).toHaveAttribute('aria-current', 'page');
    await expect(page.getByTestId('demo-banner')).toBeVisible();
    await expect(page.getByTestId(button), 'the settings screen is gone').toHaveCount(0);
    await settleHistory(page);                                           // the settings entry was handed back
    await expect(page).toHaveURL(/#\/demo\/today$/);
    await page.reload();
    await expect(page.getByTestId('demo-banner')).toBeVisible();
    await expect(page.locator('nav.tabs [data-tab="today"]')).toHaveAttribute('aria-current', 'page');
    expect(errors).toEqual([]);
  });
}

test('after the load, Άλλα opens its menu (not the settings page) and the settings page is one tap away again', async ({ page }) => {
  await iphone(page);
  await openSettings(page);
  await page.getByTestId('demo-season-load').click();
  await expect(page.getByTestId('demo-banner')).toBeVisible();
  await page.locator('nav.tabs [data-tab="more"]').click();
  await expect(page.getByTestId('more-menu')).toBeVisible();
  await page.getByTestId('open-settings').click();
  await expect(page.getByTestId('demo-season-load')).toBeVisible();
});
