import { expect, test } from '@playwright/test';
import { iphone } from './helpers/iphone';
import { setup, spray } from './helpers/farm';

// q-2e: after a refused save the spray form moves focus to the first error message in the NEXT animation frame. On a slow phone (or a slow CI runner) that frame can land after the person has already tapped
// a field to correct it: focus was pulled away from the field and the first characters typed were lost (WebKit CI 2026-12-03: spray-more.spec.ts:7 and spray.spec.ts:122, the typed value was missing from a form that was otherwise intact).
// Here the frame is held back by hand and let go right after the field is tapped: the late frame must leave focus where the person put it.
const VARIANT = process.env.Q2L_VARIANT ?? 'A';   // PROBE (q-2l r2): A = hold from page start (as on main), B = hold only after setup()
test('a late frame after a refused save does not pull focus away from the field the person has just tapped', async ({ page }) => {
  const T0 = Date.now(); const log = (m: string) => console.log(`[q2l] ${VARIANT} +${Date.now() - T0}ms ${m}`);
  await page.addInitScript((variant) => {
    const held: FrameRequestCallback[] = [];
    const native = window.requestAnimationFrame.bind(window);
    const q = { native, calls: 0, heldNow: () => held.length, stacks: {} as Record<string, number>, hold: variant === 'A' };
    (window as unknown as { __q2l: typeof q }).__q2l = q;
    window.requestAnimationFrame = (cb) => {
      q.calls++;
      if (!q.hold) return native(cb);
      const s = (new Error().stack || '').split('\n').slice(1, 3).map((x) => x.trim().slice(0, 70)).join(' | ');
      q.stacks[s] = (q.stacks[s] || 0) + 1;
      return held.push(cb);
    };
    (window as unknown as { __frame: () => void }).__frame = () => { while (held.length) held.shift()!(performance.now()); };
  }, VARIANT);
  page.on('console', (m) => { if (m.text().startsWith('[q2l-page]')) log(m.text()); });
  const errors = await iphone(page);
  let done = false;
  const watchdog = setTimeout(async () => {
    if (done) return;
    const race = <T>(p: Promise<T>, ms = 3000) => Promise.race([p, new Promise<string>((r) => setTimeout(() => r('TIMEOUT'), ms))]);
    log('WATCHDOG: setup still running after 20 s');
    log('page: ' + JSON.stringify(await race(page.evaluate(async () => {
      const q = (window as unknown as { __q2l: { native: (cb: () => void) => number; calls: number; heldNow: () => number; stacks: Record<string, number> } }).__q2l;
      const nativeFrame = await Promise.race([new Promise((r) => q.native(() => r('frame'))), new Promise((r) => setTimeout(() => r('NO FRAME in 2 s'), 2000))]);
      return { vis: document.visibilityState, focus: document.hasFocus(), calls: q.calls, held: q.heldNow(), stacks: q.stacks, nativeFrame, form: document.body.hasAttribute('data-form'), note: !!document.querySelector('.offline-note'), url: location.hash };
    }), 6000)));
    for (const id of ['crops', 'parcels']) {
      const loc = page.locator(`nav.tabs [data-tab="${id}"]`);
      log(`box ${id}: ` + JSON.stringify(await race(Promise.all([loc.boundingBox({ timeout: 2000 }), new Promise((r) => setTimeout(r, 120)).then(() => loc.boundingBox({ timeout: 2000 }))]))));
    }
    const t = Date.now();
    log('trial click crops: ' + String(await race(page.locator('nav.tabs [data-tab="crops"]').click({ trial: true, timeout: 3000 }).then(() => 'OK ' + (Date.now() - t) + 'ms', (e) => String(e.message).replace(/\s+/g, ' ').slice(0, 400)), 5000)));
    const t2 = Date.now();
    log('screenshot: ' + String(await race(page.screenshot({ timeout: 3000 }).then(() => 'OK ' + (Date.now() - t2) + 'ms', (e) => 'FAIL ' + String(e.message).slice(0, 120)), 5000)));
  }, Number(process.env.Q2L_WD ?? 20000));
  await setup(page, true);
  done = true; clearTimeout(watchdog); log('setup done');
  if (VARIANT === 'B') await page.evaluate(() => { (window as unknown as { __q2l: { hold: boolean } }).__q2l.hold = true; });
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
