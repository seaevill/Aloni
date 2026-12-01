import { expect, type Page } from '@playwright/test';

/**
 * Closes the open detail sheet and waits until the ADDRESS has caught up. The address (`#/demo/today/sheet/job/<id>`) is rewritten by an effect after the render, a frame or more
 * after the tap, so a reload (or a page.reload() after a quick IndexedDB write) inside that window reopens the sheet that was just closed (hata-42). A test that closes a sheet
 * and then reloads must wait for the settled state the app exposes: the sheet is gone AND the address no longer names it.
 */
export async function closeSheetAndSettle(page: Page): Promise<void> {
  await page.getByTestId('sheet-close').click();
  await expect(page.getByTestId('sheet-close')).toHaveCount(0);
  await expect.poll(() => page.evaluate(() => location.hash)).not.toContain('/sheet/');
}
