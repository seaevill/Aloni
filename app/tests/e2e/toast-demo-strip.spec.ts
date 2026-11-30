import { expect, test } from '@playwright/test';
import { goTab } from './helpers/tabs';

// hata-24 (meeting 2026-11-30, M22): the floating «ready offline» note («Έτοιμο και χωρίς σήμα») sat on top of the amber Demo strip.
// The Demo strip must always be visible (safety rule 4): at 320, 375 and 390 px the note and the strip never share a pixel.
for (const width of [320, 375, 390]) {
  test(`the «ready offline» note never covers the Demo strip (${width} px)`, async ({ page }) => {
    await page.setViewportSize({ width, height: 667 });
    await page.goto('/');
    await page.getByTestId('empty-state').locator('button').nth(1).click();           // load the Demo farm
    await expect(page.getByTestId('today-counts')).toBeVisible();
    await goTab(page, 'today');
    await page.evaluate(() => window.__aloniTest?.offlineReady());
    const note = page.getByTestId('offline-ready');
    await expect(note).toBeVisible();
    const ribbon = page.getByTestId('demo-banner');
    await expect(ribbon).toBeVisible();
    const a = await note.boundingBox(); const b = await ribbon.boundingBox();
    if (!a || !b) throw new Error('no box');
    const apart = a.y >= b.y + b.height || b.y >= a.y + a.height || a.x >= b.x + b.width || b.x >= a.x + a.width;
    expect(apart, `note ${JSON.stringify(a)} vs strip ${JSON.stringify(b)}`).toBe(true);
  });
}

// the worker view has its own layout (a tray at the bottom instead of the nav): the note must clear the strip there too
test('the «ready offline» note never covers the Demo strip in the worker view (375 px)', async ({ page }) => {
  await page.goto('/');
  await page.getByTestId('empty-state').locator('button').nth(1).click();
  await expect(page.getByTestId('today-counts')).toBeVisible();
  await goTab(page, 'more');
  await page.getByTestId('open-worker-view').click();
  await expect(page.getByTestId('worker-app')).toBeVisible();
  await page.evaluate(() => window.__aloniTest?.offlineReady());
  const note = page.getByTestId('offline-ready');
  await expect(note).toBeVisible();
  const a = await note.boundingBox(); const b = await page.getByTestId('demo-banner').boundingBox();
  if (!a || !b) throw new Error('no box');
  expect(a.y >= b.y + b.height || b.y >= a.y + a.height, `note ${JSON.stringify(a)} vs strip ${JSON.stringify(b)}`).toBe(true);
});
