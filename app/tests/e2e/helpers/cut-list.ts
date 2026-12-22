import { expect, type Locator, type Page } from '@playwright/test';
import { closeSheetAndSettle } from './sheet';

// rk-1 (4c-1): the planting rows are read in the «Λίστα κοπής» sheet, not on Σήμερα (they leave Σήμερα in a later slice; the sheet draws the same CutRow). Tests take rows from the locator this returns, never from the page.
export async function openCutList(page: Page): Promise<Locator> {
  await page.getByTestId('num-cut').click();
  const list = page.getByTestId('sheet-cut');
  await expect(list).toBeVisible();
  await expect(list.getByTestId('sheet-loading')).toHaveCount(0);
  return list;
}
export const closeCutList = closeSheetAndSettle;
/** A tap on the first row of the list: a free planting opens its crop, a waiting or unknown one the wait sheet (the list is replaced by that sheet). */
export async function tapFirstCutRow(page: Page): Promise<void> {
  await (await openCutList(page)).getByTestId('cut').first().click();
}
