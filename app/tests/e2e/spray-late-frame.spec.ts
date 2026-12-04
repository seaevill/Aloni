import { expect, test } from '@playwright/test';
import { iphone } from './helpers/iphone';
import { setup, spray } from './helpers/farm';

// q-2e: after a refused save the spray form moves focus to the first error message in the NEXT animation frame. On a slow phone (or a slow CI runner) that frame can land after the person has already tapped
// a field to correct it: focus was pulled away from the field and the first characters typed were lost (WebKit CI 2026-12-03: spray-more.spec.ts:7 and spray.spec.ts:122, the typed value was missing from a form that was otherwise intact).
// Here the frame is held back by hand and let go right after the field is tapped: the late frame must leave focus where the person put it.
// q-2l: the hold used to start at page load and to hand back `held.push(cb)` (1, 2, 3 ...) as the frame id. Preact (hooks, afterNextFrame) cancels the id of its own frame 35 ms later, and those small numbers are ALSO the ids of the real frame requests
// Playwright makes for its «stable» check of a click: a cancel met Playwright's pending request, its check never came back, and the click waited 60 s (WebKit CI, spray-late-frame.spec.ts, setup()). So: the hold starts only after setup()
// (the farm is built exactly as in every other spec), the ids it hands out are numbers no real frame request has (from 1e9), and a cancel of such an id drops the held frame, as a real browser would.
test('a late frame after a refused save does not pull focus away from the field the person has just tapped', async ({ page }) => {
  await page.addInitScript(() => {
    const held: Array<[number, FrameRequestCallback]> = [];
    const realRequest = window.requestAnimationFrame.bind(window);
    const realCancel = window.cancelAnimationFrame.bind(window);
    let holding = false; let id = 1e9;
    window.requestAnimationFrame = (cb) => { if (!holding) return realRequest(cb); held.push([++id, cb]); return id; };
    window.cancelAnimationFrame = (n) => { const at = held.findIndex((h) => h[0] === n); if (at >= 0) held.splice(at, 1); else realCancel(n); };
    const w = window as unknown as { __hold: () => void; __frame: () => void };
    w.__hold = () => { holding = true; };
    w.__frame = () => { while (held.length) held.shift()![1](performance.now()); };
  });
  const errors = await iphone(page);
  await setup(page, true);
  await page.evaluate(() => (window as unknown as { __hold: () => void }).__hold());   // from here on a requested frame waits for __frame()
  await spray(page);
  const more = page.getByTestId('spray-more');
  await more.locator('summary').click();
  await page.getByTestId('spray-bbch').fill('1');
  await page.getByTestId('spray-save').click();
  await expect(page.getByText('δύο ψηφία').first()).toBeVisible();   // refused, the message is on screen, the frame has NOT run
  await page.getByTestId('spray-bbch').click();                        // the person taps the field to correct it ...
  await page.evaluate(() => (window as unknown as { __frame: () => void }).__frame());   // ... and only now the late frame arrives
  await expect(page.getByTestId('spray-bbch')).toBeFocused();
  await page.keyboard.press('End'); await page.keyboard.type('2');
  await expect(page.getByTestId('spray-bbch')).toHaveValue('12');
  expect(errors).toEqual([]);
});

// the same frame, when the person has NOT moved on: the message still gets the focus (screen readers announce it), as before
test('a refused save still moves focus to the error message when nothing else has focus', async ({ page }) => {
  const errors = await iphone(page);
  await setup(page, true);
  await spray(page);
  await page.getByTestId('spray-more').locator('summary').click();
  await page.getByTestId('spray-bbch').fill('1');
  await page.getByTestId('spray-save').click();
  await expect(page.locator('.msg.error[role="alert"]').first()).toBeFocused();
  expect(errors).toEqual([]);
});
