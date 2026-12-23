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

/**
 * hata-109: waits until the element has stopped moving down the page: its top (page coordinates) is the same on `frames` animation frames in a row. After a record is saved, Σήμερα is drawn again and grows in stages for about half a second
 * (the sentences about the day, the done rows, then the loads line, each read from the phone's database), which pushes a row near the bottom down by 4 px and then by 66 px. A tap that is in flight when the page moves gets its press on
 * the row and its release on whatever slid under the finger, and the browser sends the click to their common ancestor: the row never opens (hata-45 found the same after a Demo load; WebKit CI, hata-64 spec). Call it after the
 * screen's own «done» signals (the rows the save adds), never instead of them. Nothing is skipped or relaxed: the tap that follows is the same tap.
 */
export async function settleLayout(page: Page, testId: string, frames = 20): Promise<void> {
  await page.getByTestId(testId).first().evaluate((el, n) => new Promise<void>((done) => {
    const top = (): number => Math.round(el.getBoundingClientRect().top + window.scrollY);
    let last = top(); let same = 0;
    const tick = (): void => {
      const now = top();
      same = now === last ? same + 1 : 0; last = now;
      if (same >= n) done(); else requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }), frames);
}

/**
 * q-2m: taps `testId` only once it has stopped moving (settleLayout), then taps it. After a Demo load Σήμερα is still drawn in stages, and the «Εργασίες» line (`tasks-counts`) slid ~99 px up 38-284 ms before a tap (probe #1097);
 * a press and release that straddle such a move are sent to their common ancestor and the sheet never opens (WebKit CI, #1084 and #1194). The tap itself is the ordinary tap: nothing is forced and the assertions after it stay.
 */
export async function tapSettled(page: Page, testId: string): Promise<void> {
  await settleLayout(page, testId);
  await page.getByTestId(testId).first().click();
}

/** hata-169: waits until nothing in the page has been added, removed or rewritten for `quiet` ms, so a screen that reads its rows from the phone's database is measured after they are drawn, not before. Resolves anyway after 5 s of constant change. */
export async function settleDrawn(page: Page, quiet = 300): Promise<void> {
  await page.evaluate((ms) => new Promise<void>((done) => {
    let timer = 0;
    const end = (): void => { seen.disconnect(); clearTimeout(timer); clearTimeout(cap); done(); };
    const seen = new MutationObserver(() => { clearTimeout(timer); timer = window.setTimeout(end, ms); });
    const cap = window.setTimeout(end, 5000);
    seen.observe(document.body, { subtree: true, childList: true, characterData: true });
    timer = window.setTimeout(end, ms);
  }), quiet);
}
