import { expect, test, type Page } from '@playwright/test';
import { fixClock } from './helpers/clock';
import { iphone } from './helpers/iphone';
import { openSettings } from './helpers/tabs';
import { loadDemoAndSettle } from './helpers/demo';
import { tapSettled } from './helpers/settle';

// hata-140 (resilience, follows hata-138): with the notes on the SERVER (SQL 0039) the box lists the day_notes rows of this phone. When that read was refused the list was EMPTY, with the field and the button, as if there were no notes
// (the notes were there; a note typed then looked like the first). Like hata-128..139 the browser refuses every read of ONE table, from the test side only (the app has no hook). The existing error band must show, no field, no button.
test.describe.configure({ retries: 0 });   // a resilience test is never retried
test.use({ viewport: { width: 375, height: 812 }, serviceWorkers: 'block' });

const BREAK = `(() => {
  const bad = (self) => { const n = (self.objectStore ? self.objectStore.name : self.name); if (sessionStorage.getItem('__breakRead') === '1' && n === 'day_notes') throw new DOMException('read refused by the test', 'UnknownError'); };
  for (const [proto, names] of [[IDBIndex.prototype, ['getAll', 'openCursor', 'openKeyCursor', 'get', 'count']], [IDBObjectStore.prototype, ['getAll', 'openCursor', 'get', 'count']]]) {
    for (const m of names) { const orig = proto[m]; proto[m] = function (...a) { bad(this); return orig.apply(this, a); }; }
  }
})();`;

async function serverNotes(page: Page): Promise<void> {
  await page.addInitScript(BREAK);
  await fixClock(page);
  await iphone(page);
  await openSettings(page);
  await loadDemoAndSettle(page, 'demo-season-load');
  await page.evaluate(() => new Promise<void>((ok) => { const r = indexedDB.open('aloni'); r.onsuccess = () => { const tx = r.result.transaction('settings', 'readwrite'); tx.objectStore('settings').put({ key: 'readiness', value: { migration: '0039', advisor: true } }); tx.oncomplete = () => ok(); }; }));
  await page.reload();
  await tapSettled(page, 'tasks-counts');
  const sheet = page.getByTestId('sheet-jobs');
  await sheet.getByTestId('note-text').fill('Ποτίστε το σπανάκι');
  await sheet.getByTestId('note-add').click();
  await expect(sheet.getByTestId('note').filter({ hasText: 'Ποτίστε το σπανάκι' })).toBeVisible();
}

test('control: with day_notes readable the server note is listed with its field and button, no error band', async ({ page }) => {
  await serverNotes(page);
  await page.reload();   // the sheet is still in the address
  const notes = page.getByTestId('sheet-jobs').getByTestId('notes');
  await expect(notes.getByTestId('note').filter({ hasText: 'Ποτίστε το σπανάκι' })).toBeVisible();
  await expect(notes.getByTestId('note-add')).toBeVisible();
  await expect(notes.getByTestId('error-state')).toHaveCount(0);
});

test('server notes: day_notes unreadable → the error band, not an empty list with a field; «Δοκιμή ξανά» brings the note back', async ({ page }) => {
  await serverNotes(page);
  await page.evaluate(() => sessionStorage.setItem('__breakRead', '1'));
  await page.reload();   // the sheet is still in the address: it opens again and its notes box reads the refused table
  const notes = page.getByTestId('sheet-jobs').getByTestId('notes');
  await expect(notes.getByTestId('error-state')).toBeVisible();
  await expect(notes.getByTestId('note-text'), 'a list that did not read is not «no notes»: nothing can be typed into it').toHaveCount(0);
  await expect(notes.getByTestId('note-add')).toHaveCount(0);
  await expect(notes.getByTestId('note')).toHaveCount(0);
  await page.evaluate(() => sessionStorage.removeItem('__breakRead'));
  await notes.getByTestId('error-state').getByRole('button').click();
  await expect(notes.getByTestId('note').filter({ hasText: 'Ποτίστε το σπανάκι' })).toBeVisible();
  await expect(notes.getByTestId('error-state')).toHaveCount(0);
});
