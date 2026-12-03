import { expect, test, type Page } from '@playwright/test';
import { iphone } from './helpers/iphone';
import { openSettings } from './helpers/tabs';
import { fixClock } from './helpers/clock';
import { closeSheetAndSettle } from './helpers/sheet';
import { loadDemoAndSettle } from './helpers/demo';

// hata-61: a sheet's own history entry is pushed in the commit that draws it (a layout effect), not after the paint. The page below taps the row and reads the history in the MutationObserver callback that sees the sheet
// appear: that callback runs in the microtask right after the commit and BEFORE any passive effect (those wait for the next frame), so the read is deterministic: no sleep, no polling. With the old effect it saw no entry.
test.use({ viewport: { width: 375, height: 812 } });

async function lateJobPage(page: Page): Promise<void> {
  await fixClock(page);
  await iphone(page);
  await openSettings(page);
  await loadDemoAndSettle(page, 'demo-season-load');
  await expect(page.getByTestId('demo-banner')).toBeVisible();
  await page.locator('nav.tabs [data-tab="today"]').click();
  await expect(page.getByTestId('jobs-overdue').getByTestId('job-planned').first()).toBeVisible();
}

const tapAndRead = (page: Page) => page.evaluate(() => new Promise<{ aloni?: number; hash: string }>((ok) => {
  const seen = (): { aloni?: number; hash: string } => ({ aloni: (history.state as { aloni?: number } | null)?.aloni, hash: location.hash });
  const mo = new MutationObserver(() => { if (document.querySelector('[data-testid="sheet-job"]')) { mo.disconnect(); ok(seen()); } });
  mo.observe(document.body, { childList: true, subtree: true });
  (document.querySelector('[data-testid="jobs-overdue"] [data-testid="job-planned"]') as HTMLElement).click();
}));

test('hata-61: the moment a sheet is drawn its history entry and address are already there', async ({ page }) => {
  await lateJobPage(page);
  const at = await tapAndRead(page);
  expect(at.aloni, 'the sheet\'s own entry is pushed in the same commit that draws it').toBe(1);
  expect(at.hash).toMatch(/^#\/demo\/today\/sheet\/job\//);
});

test('hata-61: a Back right after the sheet is drawn closes the sheet and stays in the app', async ({ page }) => {
  await lateJobPage(page);
  const at = await tapAndRead(page);
  expect(at.aloni).toBe(1);
  await page.evaluate(() => { history.back(); });                         // in the same turn as the draw: no effect, no paint in between
  await expect(page.getByTestId('sheet-job')).toHaveCount(0);
  await expect(page.getByTestId('jobs-overdue').getByTestId('job-planned').first()).toBeVisible();
  await expect.poll(() => page.evaluate(() => location.hash)).toBe('#/demo/today');
  await expect.poll(() => page.evaluate(() => (history.state as { aloni?: number } | null)?.aloni)).toBeUndefined();
});

test('hata-61: a reload right after the sheet is drawn comes back to the same sheet', async ({ page }) => {
  await lateJobPage(page);
  const at = await tapAndRead(page);
  await page.reload();
  await expect(page.getByTestId('sheet-job')).toBeVisible();
  expect(await page.evaluate(() => location.hash)).toBe(at.hash);
  await closeSheetAndSettle(page);
});
