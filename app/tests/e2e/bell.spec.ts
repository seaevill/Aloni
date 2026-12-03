import { expect, test } from '@playwright/test';
import { iphone } from './helpers/iphone';
import { closeSheetAndSettle } from './helpers/sheet';
import { setup, spray } from './helpers/farm';
import { openSettings } from './helpers/tabs';

// E2 the bell on Σήμερα: nothing new at first (the first look starts the clock, old jobs are not «new»); a job finished afterwards shows a count; opening the list shows it and clears the count.
test.use({ viewport: { width: 375, height: 812 } });

const putJob = (page: import('@playwright/test').Page, id: string, status: string, doneAt: string | null) => page.evaluate(([jid, st, at]) => new Promise<void>((ok, bad) => {
  const open = indexedDB.open('aloni');
  open.onerror = () => bad(new Error('open'));
  open.onsuccess = () => {
    const db = open.result; const tx = db.transaction(['parcels', 'jobs'], 'readwrite');
    const g = tx.objectStore('parcels').getAll();
    g.onsuccess = () => { tx.objectStore('jobs').put({ id: jid, farm_id: (g.result[0] as { farm_id: string }).farm_id, kind: 'spray', status: st, done_at: at, created_at: new Date(Date.now() - 3_600_000).toISOString(), updated_at: new Date().toISOString() }); };
    tx.oncomplete = () => { db.close(); ok(); }; tx.onerror = () => bad(new Error('tx'));
  };
}), [id, status, doneAt] as const);

test('the bell counts a job finished after the last look, lists it, and the count clears', async ({ page }) => {
  await iphone(page);
  await setup(page, true);
  await page.locator('nav.tabs [data-tab="today"]').click();
  const bell = page.getByTestId('bell');
  await expect(bell).toBeVisible();
  expect((await bell.boundingBox())!.height).toBeGreaterThanOrEqual(56);
  await expect(page.getByTestId('bell-count')).toHaveCount(0);                      // first look: nothing is new
  await bell.click();
  await expect(page.getByTestId('sheet-notices').getByTestId('sheet-why')).toContainText('Δεν υπάρχει τίποτα νέο');
  await closeSheetAndSettle(page);
  await putJob(page, 'job-bell-1', 'done', new Date().toISOString());   // a worker finishes a job after the owner last looked (ev-48: it was planned an hour ago and changed now; a job born finished is the owner's own record and is not news to him)
  await page.reload();
  await expect(page.getByTestId('bell-count')).toHaveText('1');
  await expect(bell).toHaveAccessibleName(/1/);
  await bell.click();
  await expect(page.getByTestId('notice')).toHaveCount(1);
  await expect(page.getByTestId('notice')).toContainText('Η εργασία ολοκληρώθηκε');
  expect(await page.evaluate(() => location.hash)).toContain('/sheet/notices/owner');
  await page.getByTestId('sheet-close').click();
  await expect(page.getByTestId('bell-count')).toHaveCount(0);                      // looked at: the count clears
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);
});

// ev-48 (U23): a spray the owner records himself is not «news» to him: right after saving it the bell has no count (it used to say «1: Η εργασία ολοκληρώθηκε», his own action echoed back).
test('the spray the owner records himself does not ring his own bell', async ({ page }) => {
  await iphone(page);
  await setup(page, true);
  await page.locator('nav.tabs [data-tab="today"]').click();
  await expect(page.getByTestId('bell')).toBeVisible();
  await page.getByTestId('bell').click();                                           // the first look starts the clock
  await closeSheetAndSettle(page);
  await page.evaluate(() => new Promise<void>((ok, bad) => {          // he last looked three hours ago, so the spray (started an hour ago) is after his last look: only the author rule keeps it out of the bell
    const o = indexedDB.open('aloni'); o.onerror = () => bad(new Error('open'));
    o.onsuccess = () => {
      const db = o.result; const tx = db.transaction('settings', 'readwrite'); const st = tx.objectStore('settings'); const all = st.getAll();
      all.onsuccess = () => { for (const r of all.result as { key: string }[]) if (r.key.startsWith('bell_seen_at:')) st.put({ ...r, value: new Date(Date.now() - 3 * 3_600_000).toISOString() }); };
      tx.oncomplete = () => { db.close(); ok(); }; tx.onerror = () => bad(new Error('tx'));
    };
  }));
  await page.reload();
  await expect(page.getByTestId('bell')).toBeVisible();
  await spray(page);
  await page.getByTestId('spray-save').click();
  await expect(page.getByTestId('spray-saved')).toBeVisible();
  await expect(page.getByTestId('bell')).toBeVisible();
  await expect(page.getByTestId('bell-count'), 'his own record is not counted').toHaveCount(0);
  await page.getByTestId('bell').click();
  await expect(page.getByTestId('notice')).toHaveCount(0);
});

// The worker's screen has the same bell (her own new jobs); on the demo farm nothing was assigned after she looked, so it starts empty and opens the reason.
test('the worker screen has the bell: 56 px, no count at first, and a reason when opened', async ({ page }) => {
  await iphone(page);
  await openSettings(page);
  await page.locator('main button.btn').first().click();          // the demo farm (it has the worker view)
  await expect(page.getByTestId('demo-banner')).toBeVisible();      // wait until the demo is loaded: its banner pushes the page down, a tap sent before it lands on the wrong spot
  await page.locator('nav.tabs [data-tab="more"]').click();          // ev-48: the load left the settings page (it opens Σήμερα): Άλλα opens its menu
  await page.getByTestId('open-worker-view').click();
  const bell = page.getByTestId('worker-app').getByTestId('bell');
  await expect(bell).toBeVisible();
  expect((await bell.boundingBox())!.height).toBeGreaterThanOrEqual(56);
  await expect(page.getByTestId('bell-count')).toHaveCount(0);
  await bell.click();
  await expect(page.getByTestId('sheet-notices').getByTestId('sheet-why')).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);
});
