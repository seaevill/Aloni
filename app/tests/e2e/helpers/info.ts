import { expect, type Page } from '@playwright/test';

/**
 * q-3i: opens «Άλλα → Πληροφορίες» and waits until the data controller's details have been read. Until then the controller card and the privacy paragraph are not drawn and every button under them
 * («agsheet-open», «account-open») sits about 1200 px higher than where it ends up. A tap in flight when they arrive gets its press on the button and its release on whatever took its place:
 * the button keeps the focus, no sheet opens and the next step waits for the whole test timeout (main 6945376, CI run 52693239393, account-wipe-two-tabs-143m). Call it from the Άλλα menu.
 */
export async function openInfo(page: Page): Promise<void> {
  await page.getByTestId('open-info').click();
  await expect(page.getByTestId('info-privacy')).toBeVisible();   // drawn in the same render as the controller card, only once the read has succeeded
}
