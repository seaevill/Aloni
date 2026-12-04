import { test } from '@playwright/test';
// PROBE (q-2l r2): does a page that calls cancelAnimationFrame(id) with an id it made up (as Preact does with the id the held requestAnimationFrame handed back) stop Playwright's own «stable» check of a click?
const MODE = process.env.Q2L_EXP_MODE ?? 'none';
test('click on a button while the page cancels frame ids', async ({ page }) => {
  await page.addInitScript((mode) => {
    const nativeCancel = window.cancelAnimationFrame.bind(window);
    let ticks = 0; (window as unknown as { __ticks: () => number }).__ticks = () => ticks;
    if (mode === 'sweep') setInterval(() => { ticks++; for (let i = 1; i < 400; i++) nativeCancel(i); }, 1);   // every small id, every ms: certain to meet Playwright's
    if (mode === 'preact') {   // what the app does with the hold of main: a fake id handed out by the held requestAnimationFrame, cancelled 100 ms later by the app's own code (Preact hooks)
      const held: unknown[] = [];
      window.requestAnimationFrame = (cb) => held.push(cb);
      setInterval(() => { ticks++; const id = held.push(() => {}); setTimeout(() => nativeCancel(id), 100); if (held.length > 60) held.length = 0; }, 20);
    }
  }, MODE);
  await page.route('http://q2l.test/', (r) => r.fulfill({ contentType: 'text/html', body: '<button id=b style="margin:40px" onclick="document.title=\'clicked\'">x</button>' }));
  await page.goto('http://q2l.test/');   // a real navigation: the init script and its timer belong to this document
  const t = Date.now(); const lines: string[] = [];
  for (let i = 0; i < 12; i++) {
    const t0 = Date.now();
    lines.push(await page.locator('#b').click({ timeout: 2000 }).then(() => `${Date.now() - t0}ms`, (e) => 'STALL: ' + String(e.message).replace(/\s+/g, ' ').slice(-120)));
  }
  const ticks = await page.evaluate(() => (window as unknown as { __ticks: () => number }).__ticks());
  console.log(`[exp] mode=${MODE} timer ticks=${ticks} 12 clicks in ${Date.now() - t} ms: ${lines.join(' | ')}`);
});
