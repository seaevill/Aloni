import { expect, type Page } from '@playwright/test';

/**
 * Waits until no CSS transition or animation is running, so that axe (or any pixel-based check) sees the screen the person sees once it has settled.
 * hata-83: a click makes Playwright scroll the Save button into view, the screen's small app-bar title then fades in over 200 ms (opacity 0 -> 1), and axe run
 * in that window measured the text at ~0.4 opacity: "Add soil analysis" #9c9f97 on #f5f2e9 = 2.39 (WebKit CI probe; at 0 and 60 ms and at rest: no violation).
 * Nothing is excluded or relaxed: the same rule runs on the same elements, only after the fade. Polls, because a scroll event can start a fade a frame after the click returns.
 */
export async function settleMotion(page: Page): Promise<void> {
  await expect.poll(() => page.evaluate(() => document.getAnimations().length), { message: 'no transition or animation is still running' }).toBe(0);
}
