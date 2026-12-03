import { expect, test } from '@playwright/test';
import { iphone } from './helpers/iphone';
import { setup, spray } from './helpers/farm';

// q-2e: after a refused save the spray form moves focus to the first error message in the NEXT animation frame. On a slow phone (or a slow CI runner) that frame can land after the person has already tapped
// a field to correct it: focus was pulled away from the field and the first characters typed were lost (WebKit CI 2026-12-03: spray-more.spec.ts:7 and spray.spec.ts:122, the typed value was missing from a form that was otherwise intact).
// Here the frame is held back by hand and let go right after the field is tapped: the late frame must leave focus where the person put it.
test('a late frame after a refused save does not pull focus away from the field the person has just tapped', async ({ page }) => {
  await page.addInitScript(() => {
    const held: FrameRequestCallback[] = [];
    window.requestAnimationFrame = (cb) => held.push(cb);
    (window as unknown as { __frame: () => void }).__frame = () => { while (held.length) held.shift()!(performance.now()); };
  });
  const errors = await iphone(page);
  await setup(page, true);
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
