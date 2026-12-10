import { expect, test } from '@playwright/test';
import { iphone } from './helpers/iphone';
import { openWorkerView } from './helpers/tabs';

// q-2k (2026-12-04): on the worker screen the «ready offline» note makes room at the page end (hata-99: the tray's top margin). A touch anywhere dismissed the note on POINTERDOWN, the room went away while the finger was still down,
// the page (scrolled to its end) shrank and the button slid 56 px under the finger: the release landed beside the button and the tap did nothing («Προσθήκη» without an answer; 9 of 40 local runs of tomorrow-notes.spec.ts).
// The tap must still reach the button the finger went down on.
test.use({ viewport: { width: 375, height: 812 } });

test('worker screen at the page end: a tap on «Προσθήκη» while the «ready offline» note is up still reaches the button', async ({ page }) => {
  await iphone(page);
  await page.getByTestId('empty-state').locator('button').nth(1).click();
  await expect(page.getByTestId('today-counts')).toBeVisible();
  await page.locator('nav.tabs [data-tab="more"]').click();
  await openWorkerView(page);
  await expect(page.getByTestId('note-text')).toBeVisible();
  await page.evaluate(() => window.__aloniTest?.offlineReady());
  await expect(page.getByTestId('offline-ready')).toBeVisible();
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  const add = page.getByTestId('note-add');
  await expect(add).toBeInViewport();
  const box = (await add.boundingBox())!;
  // the page's real service worker may announce «ready offline» again a few ms after the tap and put the note back, so «gone» is not read from the page afterwards: the removal itself is recorded as it happens
  await page.evaluate(() => {
    const w = window as unknown as { __noteRemoved: boolean };
    w.__noteRemoved = false;
    new MutationObserver((ms) => { for (const m of ms) for (const n of Array.from(m.removedNodes)) if (n instanceof Element && n.matches('[data-testid="offline-ready"]')) w.__noteRemoved = true; }).observe(document.body, { childList: true, subtree: true });
  });
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.up();
  await expect(page.getByTestId('note-error')).toBeVisible();      // the empty note was refused: the button got its click
  await expect.poll(() => page.evaluate(() => (window as unknown as { __noteRemoved: boolean }).__noteRemoved), { timeout: 1500 }).toBe(true);   // and the touch still dismissed the note
});
