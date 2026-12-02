import { expect, type Page } from '@playwright/test';

/**
 * Closes the open detail sheet and waits until the sheet is gone AND the address no longer names it. Since hata-44 the address is written at the moment of the close (nav.ts), so the second wait is
 * normally already true when the first one is; it stays as the check that a reload right after cannot bring the sheet back (hata-42 found that it could, when an effect wrote the address a frame later).
 */
export async function closeSheetAndSettle(page: Page): Promise<void> {
  await page.getByTestId('sheet-close').click();
  await expect(page.getByTestId('sheet-close')).toHaveCount(0);
  await expect.poll(() => page.evaluate(() => location.hash)).not.toContain('/sheet/');
}

/**
 * Waits until the history entry of a form or sheet that was just closed is really gone. Closing from the screen's own button removes the entry with `history.back()` (backstack.ts `leave`), and that is a navigation
 * that lands a few milliseconds later: a `page.reload()` issued in that gap is aborted by the browser (`net::ERR_ABORTED`, hata-60). The app's entry carries `history.state.aloni`; it is gone when the traversal has landed.
 */
export async function settleHistory(page: Page): Promise<void> {
  await expect.poll(() => page.evaluate(() => (history.state as { aloni?: number } | null)?.aloni === undefined), { message: 'the closed screen\'s history entry is gone' }).toBe(true);
}
