import { expect, test } from '@playwright/test';
import { iphone } from './helpers/iphone';
import { openSettings } from './helpers/tabs';
import { fixClock } from './helpers/clock';
import { closeSheetAndSettle } from './helpers/sheet';

// hata-42: ar-20-job-detail.spec.ts «the weather of the planned day…» timed out in CI: it closed the job sheet, wrote a row and reloaded, and the sheet was open again, covering the card it then tried to tap.
// Cause: the address (`#/…/sheet/job/<id>`) follows the open sheet through an effect that runs AFTER the render, so for a moment after the close the address still names the sheet and a reload in that window
// reopens it (an address that rides the state is the intended behaviour: a reload comes back to the same sheet). The tests wait for the settled address before they reload.
test.use({ viewport: { width: 375, height: 812 } });

async function openLateJob(page: import('@playwright/test').Page): Promise<void> {
  await fixClock(page);
  await iphone(page);
  await openSettings(page);
  await page.getByTestId('demo-season-load').click();
  await expect(page.getByTestId('demo-banner')).toBeVisible();
  await page.locator('nav.tabs [data-tab="today"]').click();
  await page.getByTestId('jobs-overdue').getByTestId('job-planned').first().click();
  await expect(page.getByTestId('sheet-job')).toBeVisible();
}

test('the race: right after a close the address still names the sheet, and a reload in that window reopens it', async ({ page }) => {
  await openLateJob(page);
  const hashAtTap = await page.evaluate(() => { (document.querySelector('[data-testid="sheet-close"]') as HTMLElement).click(); return location.hash; });
  expect(hashAtTap, 'the address is rewritten after the render, not with the tap').toContain('/sheet/job/');
  await page.reload();
  await expect(page.getByTestId('sheet-job'), 'the reload came back to the sheet the address named').toBeVisible();
});

test('closeSheetAndSettle: the address is clean, so a reload keeps the sheet closed and the card can be tapped', async ({ page }) => {
  await openLateJob(page);
  await closeSheetAndSettle(page);
  await page.reload();
  const card = page.getByTestId('jobs-overdue').getByTestId('job-planned').first();
  await expect(card).toBeVisible();
  await expect(page.getByTestId('sheet-job')).toHaveCount(0);
  await card.click();
  await expect(page.getByTestId('sheet-job')).toBeVisible();
});
