import { expect, test } from '@playwright/test';
import { fixClock } from './helpers/clock';
import { iphone } from './helpers/iphone';
import { openSettings } from './helpers/tabs';
import { loadDemoAndSettle } from './helpers/demo';
import { tapSettled } from './helpers/settle';

// q-3b: in the «Εργασίες» sheet the test typed a note and tapped «note-add» at once (notes-server-unreadable.spec.ts, #1200 CI): the note field still held the text and no note was listed, i.e. the press never reached the button.
// `fill` does not depend on where the field is, a tap does: if the sheet draws a late row above the box, the button moves 99 px (its CSS transition is switched off, as the late row would not animate it) between the browser's last «is it still» check and the press (or between press and release),
// and the click goes to a common ancestor. Playwright's own checks (stable, receives pointer events) already survive a button that keeps moving or moved before the press (measured: it waits or retries), so the loss needs ONE move that lands between press and release.
// THIS test (test side only, the app is untouched) has a late row arrive 300 ms after the note is typed, OR at the press of the first tap if that comes earlier (between press and release, the worst moment, which Playwright cannot see): the button then sits 99 px lower for good.
// `tapSettled` waits until the button has stopped (the move at 300 ms is seen and waited out) and then taps. (The same test with a plain `.click()` is red: see the PR.)
test.describe.configure({ retries: 0 });
test.use({ viewport: { width: 375, height: 812 }, serviceWorkers: 'block' });

const LATE_ROW = `(() => {
  let typed = -1; let done = false;
  const find = () => document.querySelector('[data-testid="note-add"]');
  const arrive = () => { const el = find(); if (done || !el) return; done = true; el.style.transition = 'none'; el.style.transform = 'translateY(99px)'; };
  document.addEventListener('input', (e) => { if (typed < 0 && e.target && e.target.getAttribute && e.target.getAttribute('data-testid') === 'note-text') { typed = performance.now(); setTimeout(arrive, 300); } }, true);
  document.addEventListener('pointerdown', () => { if (typed >= 0) arrive(); }, true);
})();`;

test('typing a note and tapping «note-add» with tapSettled adds it although a late row moves the button 99 px after the note is typed', async ({ page }) => {
  await page.addInitScript(LATE_ROW);
  await fixClock(page);
  await iphone(page);
  await openSettings(page);
  await loadDemoAndSettle(page, 'demo-season-load');
  await tapSettled(page, 'tasks-counts');
  const sheet = page.getByTestId('sheet-jobs');
  await sheet.getByTestId('note-text').fill('Ποτίστε το σπανάκι');
  await tapSettled(page, 'note-add');
  await expect(sheet.getByTestId('note').filter({ hasText: 'Ποτίστε το σπανάκι' })).toBeVisible();
  await expect(sheet.getByTestId('note-text')).toHaveValue('');
});
