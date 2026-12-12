import { expect, test, type Page } from '@playwright/test';
import { DEMO_FARM_ID } from '../../src/config';
import { REFUSE_READ_KEY, refuseReadKey } from './helpers/refuse-write';
import { confirmMigration0037 } from './helpers/readiness';
import { holdSettings, releaseSettings } from './helpers/hold-settings';
import { openWorkerView } from './helpers/tabs';

// hata-149b. The worker screen's «today's repeating jobs»: a refused read of the list is not «none due today». It said nothing and left an unseen rejection, so a worker could not tell «nothing repeats today» from «not read» and could skip the job.
// Now it says so with the existing «Κάτι πήγε στραβά» band (state.error / state.retry exist in all four languages), and a retry shows the stored job. A resilience test is never retried.
test.describe.configure({ retries: 0 });
test.use({ viewport: { width: 375, height: 812 }, serviceWorkers: 'block' });

const SAID = 'Κάτι πήγε στραβά. Δοκιμάστε ξανά.';
const RETRY = 'Δοκιμή ξανά';
async function demo(page: Page): Promise<string[]> {
  await page.addInitScript(REFUSE_READ_KEY);
  await page.clock.setFixedTime(new Date('2026-11-23T10:00:00Z'));                  // a Monday in Athens: the Demo has one Monday rule
  const errors: string[] = []; page.on('pageerror', (e) => errors.push(String(e))); page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto('/');
  await page.getByTestId('empty-state').locator('button').nth(1).click();
  await expect(page.getByTestId('today-counts')).toBeVisible();
  return errors;
}
const openWorker = async (page: Page) => { await page.locator('nav.tabs [data-tab="more"]').click(); await openWorkerView(page); await expect(page.getByTestId('worker-app')).toBeVisible(); };

test('worker screen: a refused read of the repeating jobs says so (no unseen rejection, not a silent «none»); the retry shows the stored job', async ({ page }) => {
  const errors = await demo(page);
  await refuseReadKey(page, `recurring:${DEMO_FARM_ID}`);
  await openWorker(page);
  const band = page.getByTestId('rec-today-unread');
  await expect(band.getByTestId('error-state')).toContainText(SAID);
  await expect(band.getByRole('heading', { level: 2 })).toHaveText('Επαναλαμβανόμενες σήμερα');   // hata-149c-b (#1144 NIT 2): the band sits under the heading of the list it stands for, so the worker knows what could not be read
  expect(await page.getByTestId('rec-today-item').count()).toBe(0);
  const retry = band.getByRole('button', { name: RETRY });
  expect((await retry.boundingBox())!.height).toBeGreaterThanOrEqual(72);          // kurallar 7: worker screens have buttons of at least 72 px
  await refuseReadKey(page, undefined);
  await retry.click();
  await expect(page.getByTestId('rec-today-item')).toHaveText(['Έλεγχος χωραφιού']);   // control: what the Demo stored for a Monday
  expect(await page.getByTestId('rec-today-unread').count()).toBe(0);
  await page.goto('about:blank');
  expect(errors).toEqual([]);
});

test('worker screen: a read that succeeds draws no band, and a day with nothing due draws nothing (no new sentence on the worker screen)', async ({ page }) => {
  const errors = await demo(page);
  await openWorker(page);
  await expect(page.getByTestId('rec-today-item')).toHaveText(['Έλεγχος χωραφιού']);
  expect(await page.getByTestId('rec-today-unread').count()).toBe(0);
  await page.goto('about:blank');
  expect(errors).toEqual([]);
});

// hata-149c (#1144 SHOULD 1): while the read of the repeating jobs is only LATE (not refused), the worker screen says nothing: no band (nothing has failed yet) and no job. When it arrives, the stored job shows.
test('worker screen: while the read of the repeating jobs is still loading there is no band and no job; the answer then shows the stored job', async ({ page }) => {
  const errors = await demo(page);
  await holdSettings(page);                                                          // every read of `settings` queues behind a second connection
  await openWorker(page);
  await page.waitForTimeout(600);                                                    // long enough for a wrongly drawn band to show; far below the 5 s cap
  expect(await page.getByTestId('rec-today-unread').count()).toBe(0);
  expect(await page.getByTestId('rec-today-item').count()).toBe(0);
  await releaseSettings(page);
  await expect(page.getByTestId('rec-today-item')).toHaveText(['Έλεγχος χωραφιού']);
  expect(await page.getByTestId('rec-today-unread').count()).toBe(0);
  await page.goto('about:blank');
  expect(errors).toEqual([]);
});

// hata-149b (#1142 NIT 3): the worker's card on the SERVER path (the owner confirmed 0037). Its read has two steps (the mode, then «move what was typed on this phone»); the fields come from the server rows and used to be drawn between them.
// A read that hangs there (test side: ONE settings get that never answers) made the fields vanish after 5 s (focus lost, typed value only in memory). Now the stored card stays drawn but READ-ONLY with the band and no Save until the read has succeeded.
const HANG_KEY = `(() => {
  const get = IDBObjectStore.prototype.get;
  IDBObjectStore.prototype.get = function (key) { if (this.name === 'settings' && typeof key === 'string' && key === sessionStorage.getItem('__hangKey')) { const r = get.apply(this, arguments); for (const h of ['onsuccess', 'onerror']) Object.defineProperty(r, h, { set() {}, get() { return null; } }); return r; } return get.apply(this, arguments); };
})();`;
const hangKey = (page: Page, key: string | undefined): Promise<void> => page.evaluate((k) => (k ? sessionStorage.setItem('__hangKey', k) : sessionStorage.removeItem('__hangKey')), key);

test('worker card on the server path: a read that hangs for 5 s keeps the stored fields drawn read-only (no Save, band); the retry makes them editable again', async ({ page }) => {
  await page.clock.install();
  await page.addInitScript(HANG_KEY);
  const errors: string[] = []; page.on('pageerror', (e) => errors.push(String(e))); page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto('/');
  await confirmMigration0037(page);
  await page.reload();
  await page.locator('nav.tabs [data-tab="more"]').click();
  await page.getByTestId('open-workers').click();
  await page.getByTestId('worker-name').fill('Γιώργος');
  await page.getByTestId('worker-add').click();
  const farm = await page.evaluate(() => new Promise<string>((res) => { const r = indexedDB.open('aloni'); r.onsuccess = () => { const q = r.result.transaction('workers').objectStore('workers').getAll(); q.onsuccess = () => { r.result.close(); res(String((q.result[0] as { farm_id: string }).farm_id)); }; }; }));
  await hangKey(page, `owner_records_moved:${farm}`);                              // the second step of the card's read never answers
  await page.getByTestId('worker-open').first().click();
  const sheet = page.getByTestId('worker-card');
  await expect(sheet.getByTestId('wcard-surname')).toBeVisible();
  await sheet.getByTestId('wcard-surname').focus();                                // a finger on the field while the read is still going
  await page.clock.fastForward(5100);                                              // the cap
  await expect(sheet.getByTestId('wcard-unread').getByTestId('error-state')).toContainText(SAID);
  await expect(sheet.getByTestId('wcard-surname')).toBeVisible();                  // the fields did not vanish
  await expect(sheet.getByTestId('wcard-surname')).toBeFocused();                  // and the focus stayed
  await expect(sheet.getByTestId('wcard-surname')).not.toBeEditable();
  await expect(sheet.getByTestId('wcard-phone')).not.toBeEditable();
  expect(await sheet.getByTestId('wcard-save').count()).toBe(0);                   // no Save until the read has succeeded
  await hangKey(page, undefined);
  await sheet.getByTestId('wcard-unread').getByRole('button', { name: RETRY }).click();
  await expect(sheet.getByTestId('wcard-surname')).toBeEditable();
  await expect(sheet.getByTestId('wcard-save')).toBeVisible();
  expect(await sheet.getByTestId('wcard-unread').count()).toBe(0);
  await page.goto('about:blank');
  expect(errors).toEqual([]);
});
