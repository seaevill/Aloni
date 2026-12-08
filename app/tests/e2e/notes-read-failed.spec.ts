import { expect, test, type Page } from '@playwright/test';
import { fixClock } from './helpers/clock';
import { iphone } from './helpers/iphone';
import { openSettings } from './helpers/tabs';
import { loadDemoAndSettle } from './helpers/demo';
import { tapSettled } from './helpers/settle';

// hata-138 (resilience, safety rule 1 family): «＋ Σημείωση για αύριο» decided where the notes live (this phone or the server) from a read of the phone's settings, and read the phone's own notes from the same table.
// When that read was refused the box drew NOTHING (no message, no error band) and the rejection was never caught. Worse, a phone copy that did not read looked empty, and a note typed then would have REPLACED the notes on the phone.
// Like hata-128..135 the browser refuses every read of ONE table, from the test side only (the app has no hook). The existing error band must show, and the box (field + button) must not be offered.
test.describe.configure({ retries: 0 });   // a resilience test is never retried
test.use({ viewport: { width: 375, height: 812 }, serviceWorkers: 'block' });

const BREAK = `(() => {
  const bad = (self) => { const n = (self.objectStore ? self.objectStore.name : self.name); if (sessionStorage.getItem('__breakRead') === '1' && n === 'settings') throw new DOMException('read refused by the test', 'UnknownError'); };
  for (const [proto, names] of [[IDBIndex.prototype, ['getAll', 'openCursor', 'openKeyCursor', 'get', 'count']], [IDBObjectStore.prototype, ['getAll', 'openCursor', 'get', 'count']]]) {
    for (const m of names) { const orig = proto[m]; proto[m] = function (...a) { bad(this); return orig.apply(this, a); }; }
  }
})();`;

async function demo(page: Page): Promise<void> {
  await page.addInitScript(BREAK);
  await fixClock(page);
  await iphone(page);
  await openSettings(page);
  await loadDemoAndSettle(page, 'demo-season-load');
}
const breakReads = (page: Page): Promise<void> => page.evaluate(() => sessionStorage.setItem('__breakRead', '1'));

test('control: with the settings readable the owner sees the note box and no error band', async ({ page }) => {
  await demo(page);
  await tapSettled(page, 'tasks-counts');
  const sheet = page.getByTestId('sheet-jobs');
  await expect(sheet.getByTestId('note-text')).toBeVisible();
  await expect(sheet.getByTestId('note-add')).toBeVisible();
  await expect(sheet.getByTestId('notes').getByTestId('error-state')).toHaveCount(0);
});

test('owner (Εργασίες): settings unreadable → the error band in the notes box, no field, no button', async ({ page }) => {
  await demo(page);
  await breakReads(page);   // (no reload: with the settings unreadable the app cannot even tell which farm is open; the box is opened fresh and its read is refused)
  await tapSettled(page, 'tasks-counts');
  const sheet = page.getByTestId('sheet-jobs');
  const notes = sheet.getByTestId('notes');
  await expect(notes.getByTestId('error-state')).toBeVisible();
  await expect(notes.getByTestId('note-text'), 'nothing can be typed into a box whose place (phone / server) is not known').toHaveCount(0);
  await expect(notes.getByTestId('note-add')).toHaveCount(0);
});

test('worker screen: settings unreadable → the error band in the notes box, no field, no button', async ({ page }) => {
  await demo(page);
  await page.locator('nav.tabs [data-tab="more"]').click();
  await breakReads(page);
  await page.getByTestId('open-worker-view').click();
  const notes = page.getByTestId('notes');
  await expect(notes.getByTestId('error-state')).toBeVisible();
  await expect(notes.getByTestId('note-text')).toHaveCount(0);
  await expect(notes.getByTestId('note-add')).toHaveCount(0);
});

test('«Δοκιμή ξανά» reads again: once the settings answer, the box comes back', async ({ page }) => {
  await demo(page);
  await breakReads(page);   // (no reload: with the settings unreadable the app cannot even tell which farm is open; the box is opened fresh and its read is refused)
  await tapSettled(page, 'tasks-counts');
  const notes = page.getByTestId('sheet-jobs').getByTestId('notes');
  await expect(notes.getByTestId('error-state')).toBeVisible();
  await page.evaluate(() => sessionStorage.removeItem('__breakRead'));
  await notes.getByTestId('error-state').getByRole('button').click();
  await expect(notes.getByTestId('note-text')).toBeVisible();
  await expect(notes.getByTestId('error-state')).toHaveCount(0);
});
