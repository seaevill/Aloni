import { expect, test } from '@playwright/test';
import { iphone } from './helpers/iphone';

// q-2k (2026-12-04): on the worker screen the «ready offline» note makes room at the page end (hata-99: the tray's top margin). A touch anywhere dismissed the note on POINTERDOWN, the room went away while the finger was still down,
// the page (scrolled to its end) shrank and the button slid 56 px under the finger: the release landed beside the button and the tap did nothing («Προσθήκη» without an answer; 9 of 40 local runs of tomorrow-notes.spec.ts).
// The tap must still reach the button the finger went down on.
test.use({ viewport: { width: 375, height: 812 } });

test('worker screen at the page end: a tap on «Προσθήκη» while the «ready offline» note is up still reaches the button', async ({ page }) => {
  await iphone(page);
  await page.getByTestId('empty-state').locator('button').nth(1).click();
  await expect(page.getByTestId('today-counts')).toBeVisible();
  await page.locator('nav.tabs [data-tab="more"]').click();
  await page.getByTestId('open-worker-view').click();
  await expect(page.getByTestId('note-text')).toBeVisible();
  await page.evaluate(() => window.__aloniTest?.offlineReady());
  await expect(page.getByTestId('offline-ready')).toBeVisible();
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  const add = page.getByTestId('note-add');
  await expect(add).toBeInViewport();
  const box = (await add.boundingBox())!;
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.up();
  await expect(page.getByTestId('note-error')).toBeVisible();      // the empty note was refused: the button got its click
  await expect(page.getByTestId('offline-ready')).toHaveCount(0, { timeout: 1500 });   // and the touch still dismissed the note
});
