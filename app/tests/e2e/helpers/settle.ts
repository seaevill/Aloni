import { expect, type Locator, type Page } from '@playwright/test';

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
 * hata-109: waits until the element has stopped moving down the page: its top (page coordinates) is the same on `frames` animation frames in a row AND has been for QUIET_MS. After a record is saved, Σήμερα is drawn again and grows in stages for about half a second
 * (the sentences about the day, the done rows, then the loads line, each read from the phone's database), which pushes a row near the bottom down by 4 px and then by 66 px. A tap that is in flight when the page moves gets its press on
 * the row and its release on whatever slid under the finger, and the browser sends the click to their common ancestor: the row never opens (hata-45 found the same after a Demo load; WebKit CI, hata-64 spec). Call it after the
 * screen's own «done» signals (the rows the save adds), never instead of them. Nothing is skipped or relaxed: the tap that follows is the same tap.
 * q-3d: 20 frames alone are ~333 ms, shorter than gaps of up to 347 ms seen between two stages, hence QUIET_MS. The element is looked up again on every frame (a redrawn element is followed, a removed one is not «still»),
 * and after `limit` ms it fails with «did not settle» instead of waiting for the test's own timeout. `testId` may be a list: whichever of them is first in the page.
 */
const QUIET_MS = 500;
export async function settleLayout(page: Page, testId: string | string[], frames = 20, limit = 10_000): Promise<void> {
  const selector = [testId].flat().map((id) => `[data-testid="${id}"]`).join(', ');
  await page.locator(selector).first().waitFor({ state: 'attached' });
  await page.evaluate(({ sel, n, quiet, max }) => new Promise<void>((done, fail) => {
    let last: number | undefined; let same = 0; let since = 0; let began = -1; let moves = 0;
    const tick = (at: number): void => {
      if (began < 0) began = at;
      const el = document.querySelector(sel);
      const now = el ? Math.round(el.getBoundingClientRect().top + window.scrollY) : undefined;
      if (now !== undefined && now === last) same += 1; else { if (last !== undefined) moves += 1; same = 0; since = at; }
      last = now;
      if (same >= n && at - since >= quiet) done();
      else if (at - began >= max) fail(new Error(`settleLayout: ${sel} did not settle within ${max} ms (moved ${moves} times, last top ${now ?? 'not in the page'})`));
      else requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }), { sel: selector, n: frames, quiet: QUIET_MS, max: limit });
}

/**
 * q-2m: taps `testId` only once it has stopped moving (settleLayout), then taps it. After a Demo load Σήμερα is still drawn in stages, and the «Εργασίες» line (`tasks-counts`) slid ~99 px up 38-284 ms before a tap (probe #1097);
 * a press and release that straddle such a move are sent to their common ancestor and the sheet never opens (WebKit CI, #1084 and #1194). The tap itself is the ordinary tap: nothing is forced and the assertions after it stay.
 */
export async function tapSettled(page: Page, testId: string | string[]): Promise<void> {
  await settleLayout(page, testId);
  await page.locator([testId].flat().map((id) => `[data-testid="${id}"]`).join(', ')).first().click();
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

/**
 * q-3l: the box of a tap target, measured AT REST. A detail sheet slides up for 280 ms (`.m-sheet`, translateY), and while anything above an element is moving its box is reported from float32 coordinates:
 * a 56 px button at y ≈ 969.5 reads 55.99993896484375 (56 − 2⁻¹⁴) although its layout height is 56, and at rest it reads 56. Waits for every animation or transition on the element or one of its ancestors
 * to finish, then measures. The threshold of the caller stays exact: nothing is rounded and no margin is added. An animation that never ends makes the test time out.
 */
export async function boxAtRest(target: Locator): Promise<{ x: number; y: number; width: number; height: number }> {
  await target.evaluate(async (el) => {
    const moving = () => document.getAnimations().filter((a) => a.playState !== 'finished' && (a.effect as KeyframeEffect | null)?.target?.contains(el));
    for (let now = moving(); now.length > 0; now = moving()) await Promise.all(now.map((a) => a.finished.catch(() => undefined)));   // a cancelled one rejects: look again
  });
  const box = await target.boundingBox();
  expect(box, 'the measured element is drawn').not.toBeNull();
  return box!;
}
