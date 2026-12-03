import { expect, test } from '@playwright/test';
import { iphone } from './helpers/iphone';
import { openSettings } from './helpers/tabs';
import { fixClock } from './helpers/clock';
import { closeSheetAndSettle } from './helpers/sheet';
import { loadDemoAndSettle } from './helpers/demo';

// hata-42 found it, hata-44 fixed it. The address (`#/…/sheet/job/<id>`) follows the open sheet. It used to be rewritten by an effect AFTER the render, so for a moment after a close it still named the sheet, and a reload
// (or a PWA restart) in that window reopened the sheet that was just closed (ar-20-job-detail.spec timed out on it). hata-44: the address is now written at the moment the sheet opens and closes (nav.ts, from the sheet signal),
// and the effect in App.tsx stays as the fallback. The first test below USED to pin the race («after a DOM-click close the address still names the sheet»); that is a deliberate change of behaviour, not a loosening:
// it now asserts the opposite, that the address is clean the moment the close is tapped and that an immediate reload stays closed.
test.use({ viewport: { width: 375, height: 812 } });

async function openLateJob(page: import('@playwright/test').Page): Promise<void> {
  await fixClock(page);
  await iphone(page);
  await openSettings(page);
  await loadDemoAndSettle(page, 'demo-season-load');
  await expect(page.getByTestId('demo-banner')).toBeVisible();
  await page.locator('nav.tabs [data-tab="today"]').click();
  await page.getByTestId('jobs-overdue').getByTestId('job-planned').first().click();
  await expect(page.getByTestId('sheet-job')).toBeVisible();
}

test('hata-44: the address is clean the moment a sheet is closed, and an immediate reload keeps it closed', async ({ page }) => {
  await openLateJob(page);
  const hashAtTap = await page.evaluate(() => { (document.querySelector('[data-testid="sheet-close"]') as HTMLElement).click(); return location.hash; });   // read in the same turn as the tap: no render, no effect has run yet
  expect(hashAtTap, 'the address is written with the tap, not after the render').not.toContain('/sheet/');
  expect(hashAtTap).toMatch(/^#\/demo\/today$/);
  await page.reload();
  const card = page.getByTestId('jobs-overdue').getByTestId('job-planned').first();
  await expect(card, 'the reload came back to the page, not to the sheet').toBeVisible();
  await expect(page.getByTestId('sheet-job')).toHaveCount(0);
});

test('hata-44: the address names the sheet the moment it is opened, so an immediate reload comes back to it', async ({ page }) => {
  await openLateJob(page);
  await closeSheetAndSettle(page);
  const hashAtTap = await page.evaluate(() => { (document.querySelector('[data-testid="jobs-overdue"] [data-testid="job-planned"]') as HTMLElement).click(); return location.hash; });
  expect(hashAtTap).toContain('/sheet/job/');
  await page.reload();
  await expect(page.getByTestId('sheet-job')).toBeVisible();
});

test('hata-44: the browser Back closes the sheet and the address is clean in the same turn', async ({ page }) => {
  await openLateJob(page);
  const hashAfterBack = await page.evaluate(() => new Promise<string>((resolve) => {
    window.addEventListener('popstate', () => resolve(location.hash), { once: true });      // the app's own listener is registered first: this one sees the address after it closed the sheet
    history.back();
  }));
  expect(hashAfterBack).not.toContain('/sheet/');
  await page.reload();
  await expect(page.getByTestId('sheet-job')).toHaveCount(0);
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
