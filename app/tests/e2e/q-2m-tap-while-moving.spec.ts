import { expect, test } from '@playwright/test';
import { fixClock } from './helpers/clock';
import { iphone } from './helpers/iphone';
import { openSettings } from './helpers/tabs';
import { loadDemoAndSettle } from './helpers/demo';
import { tapSettled } from './helpers/settle';

// q-2m: a tap on «Εργασίες» (`tasks-counts`) while Σήμερα is still being drawn in stages got its press and release on different rows (WebKit CI, #1084 and #1194): the sheet never opened.
// The app's stages end within half a second; to make the window certain, THIS test (test side only, the app is untouched) moves the row 99 px up and down every 50 ms for the first 1.2 s after it first exists (the move the probe measured, #1097),
// and slides it away at the press of any tap that arrives in that window. `tapSettled` must wait for the row to stop and then open the sheet, with the same assertions as notes-read-failed.spec.ts. (The same test with a plain `.click()` is red: see the PR.)
test.describe.configure({ retries: 0 });
test.use({ viewport: { width: 375, height: 812 }, serviceWorkers: 'block' });

const MOVE = `(() => {
  let first = -1; let up = false;
  const tick = (now) => {
    const el = document.querySelector('[data-testid="tasks-counts"]');
    if (el && first < 0) first = now;
    if (first >= 0 && now - first < 1200) { const want = Math.floor((now - first) / 50) % 2 === 1; if (want !== up) { up = want; el.style.transform = up ? 'translateY(-99px)' : ''; } }
    else if (el && el.style.transform) el.style.transform = '';
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
  // a staged draw lands between the press and the release of a tap that arrives inside the window: the row slides away from under the finger
  document.addEventListener('pointerdown', () => { const el = document.querySelector('[data-testid="tasks-counts"]'); if (el && first >= 0 && performance.now() - first < 1200) el.style.transform = up ? '' : 'translateY(-99px)'; }, true);
})();`;

test('tapSettled opens «Εργασίες» although its row keeps moving for 1.2 s', async ({ page }) => {
  await page.addInitScript(MOVE);
  await fixClock(page);
  await iphone(page);
  await openSettings(page);
  await loadDemoAndSettle(page, 'demo-season-load');
  await tapSettled(page, 'tasks-counts');
  const sheet = page.getByTestId('sheet-jobs');
  await expect(sheet.getByTestId('note-text')).toBeVisible();
  await expect(sheet.getByTestId('note-add')).toBeVisible();
  await expect(sheet.getByTestId('notes').getByTestId('error-state')).toHaveCount(0);
});
