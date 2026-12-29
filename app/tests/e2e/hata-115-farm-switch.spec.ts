import { expect, test, type Page } from '@playwright/test';
import { goTab, openCustomers, openSettings } from './helpers/tabs';
import { loadDemoAndSettle } from './helpers/demo';
import { setup, spray } from './helpers/farm';
import { tapSettled } from './helpers/settle';

test.use({ viewport: { width: 375, height: 812 } });

// hata-115 (safety rule 4, P0): the real path into the bug is the global «Αναίρεση» of «Διαγραφή επίδειξης». Undo reloads the Demo and switches the active farm to it while ANY screen is open. A form
// left open used to keep its draft and save it under the NEW farm: a real spray, money entry, customer or note landed in the Demo farm, which is never synced and is removed with the Demo (hata-114 audit).
// Now the open sheet closes and the farm-bound screen is built again: no draft survives a farm switch, so nothing is written to ANY farm. Every test below walks the real path (real farm -> load Demo ->
// back to the real farm -> «Διαγραφή επίδειξης» -> open the screen within the 5 s of the toast -> type -> «Αναίρεση» -> save if the button is still there).

const undo = (page: Page) => page.getByTestId('toast').getByRole('button', { name: 'Αναίρεση' }).click();

/** Loads the Demo, goes back to the real farm and removes the Demo: the toast with «Αναίρεση» is up when this returns. */
async function removeDemoOnRealFarm(page: Page): Promise<void> {
  await openSettings(page);
  await loadDemoAndSettle(page);
  await openSettings(page);
  await page.getByRole('button', { name: 'Το κτήμα μου' }).click();
  await expect(page.getByRole('button', { name: 'Το κτήμα μου' })).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('button', { name: 'Διαγραφή επίδειξης' }).click();
  await expect(page.getByTestId('toast')).toBeVisible();
  await expect(page.getByTestId('demo-banner')).toHaveCount(0);
}

/** «Αναίρεση» and wait until the Demo is back (the farm switched). */
async function undoAndWaitForDemo(page: Page): Promise<void> {
  await undo(page);
  await expect(page.getByTestId('demo-banner')).toBeVisible();
}

/** Every record of every table on this phone that contains the marker: «store:farm» (or the settings key). */
const whereIs = (page: Page, marker: string): Promise<string[]> => page.evaluate((m) => new Promise<string[]>((ok, bad) => {
  const o = indexedDB.open('aloni'); o.onerror = () => bad(new Error('open'));
  o.onsuccess = () => {
    const names = Array.from(o.result.objectStoreNames);
    const tx = o.result.transaction(names);
    const found: string[] = [];
    for (const n of names) tx.objectStore(n).getAll().onsuccess = (e) => { for (const r of (e.target as IDBRequest<Array<Record<string, unknown>>>).result) if (JSON.stringify(r).includes(m)) found.push(`${n}:${String(r.farm_id ?? r.key)}`); };
    tx.oncomplete = () => ok(found); tx.onerror = () => bad(new Error('read'));
  };
}), marker);

const countOf = (page: Page, store: string): Promise<number> => page.evaluate((s) => new Promise<number>((res) => { const r = indexedDB.open('aloni'); r.onsuccess = () => { const q = r.result.transaction(s).objectStore(s).count(); q.onsuccess = () => res(q.result); }; }), store);

/** Saves with the button if the form is still on screen (it must not be), and waits until the form is gone either way: a save that wrote has finished by then. */
async function pressSaveIfStillThere(page: Page, button: string): Promise<void> {
  const save = page.getByTestId(button);
  if (await save.count() > 0) await save.click();
  await expect(save).toHaveCount(0);
}

test('S6 SprayForm: a spray typed on the real farm, then «Αναίρεση» of the Demo removal, is never saved to the Demo (a regulatory record)', async ({ page }) => {
  await page.goto('/');
  await setup(page, true);
  await removeDemoOnRealFarm(page);
  await goTab(page, 'today');
  await spray(page);
  await undoAndWaitForDemo(page);
  const before = await countOf(page, 'job_spray');
  const jobsBefore = await countOf(page, 'jobs');
  await pressSaveIfStillThere(page, 'spray-save');
  expect(await countOf(page, 'job_spray')).toBe(before);       // the real spray did not land in the Demo
  expect(await countOf(page, 'jobs')).toBe(jobsBefore);
});

test('S2 Money: an entry typed on the real farm is never saved to the Demo farm\'s money', async ({ page }) => {
  await page.goto('/');
  await removeDemoOnRealFarm(page);
  await goTab(page, 'more');
  await page.getByTestId('open-money').click();
  await page.getByTestId('money-add-out').click();
  await page.getByTestId('money-amount').fill('123,45');
  await page.getByTestId('money-cat-fuel').click();
  await page.getByTestId('money-note').fill('ΔΟΚΙΜΗ-115-MONEY');
  await undoAndWaitForDemo(page);
  await pressSaveIfStillThere(page, 'money-save');
  expect(await whereIs(page, 'ΔΟΚΙΜΗ-115-MONEY')).toEqual([]);
});

test('S3 Customers: a real name and phone typed on the real farm are never saved to the Demo farm', async ({ page }) => {
  await page.goto('/');
  await removeDemoOnRealFarm(page);
  await openCustomers(page);
  await page.getByTestId('customer-add').click();
  await page.getByTestId('customer-name').fill('ΔΟΚΙΜΗ-115-ΠΕΛΑΤΗΣ');
  await page.getByTestId('customer-phone').fill('6911511515');
  await undoAndWaitForDemo(page);
  await pressSaveIfStillThere(page, 'customer-save');
  expect(await whereIs(page, 'ΔΟΚΙΜΗ-115-ΠΕΛΑΤΗΣ')).toEqual([]);
  expect(await whereIs(page, '6911511515')).toEqual([]);
});

test('S4 TomorrowNotes and RecurringJobs: a note and a recurring rule typed in the jobs sheet on the real farm are never saved to the Demo farm', async ({ page }) => {
  await page.goto('/');
  await goTab(page, 'parcels');                                                                      // a real field, so that Σήμερα has its jobs line
  await page.getByTestId('empty-state').locator('button').click();
  await page.locator('main input.input').nth(0).fill('Κάτω Κάμπος'); await page.locator('main input.input').nth(1).fill('0,5');
  await page.getByTestId('parcel-save').click();
  await expect(page.getByTestId('parcel-save')).toBeHidden();
  await removeDemoOnRealFarm(page);
  await goTab(page, 'today');
  await tapSettled(page, ['jobs-none', 'tasks-counts']);
  const sheet = page.getByTestId('sheet-jobs');
  await sheet.getByTestId('note-text').fill('ΔΟΚΙΜΗ-115-ΣΗΜΕΙΩΣΗ');
  await sheet.getByTestId('rec-add').click();
  await sheet.getByTestId('rec-title').fill('ΔΟΚΙΜΗ-115-ΚΑΝΟΝΑΣ');
  await undoAndWaitForDemo(page);
  if (await sheet.count() > 0) { await sheet.getByTestId('note-add').click(); await sheet.getByTestId('rec-save').click(); }
  await expect(sheet).toHaveCount(0);                                                                // the sheet is closed by the farm switch
  expect(await whereIs(page, 'ΔΟΚΙΜΗ-115-ΣΗΜΕΙΩΣΗ')).toEqual([]);
  expect(await whereIs(page, 'ΔΟΚΙΜΗ-115-ΚΑΝΟΝΑΣ')).toEqual([]);
});

// The other forms of Σήμερα (hata-114 read them, did not measure): they are state of the same screen, so the same walk shows whether they survive the farm switch. (The observation form opens from the «+» button, which the toast
// covers at this size, so it cannot be reached inside the 5 s; it is the same Σήμερα state as these.)
for (const [name, open, save] of [['HarvestForm', 'harvest-open', 'harvest-save'], ['JobForm', 'job-open', 'job-save']] as const) {
  test(`${name}: open on the real farm when «Αναίρεση» switches to the Demo, it is closed and nothing is drafted into the Demo`, async ({ page }) => {
    await page.goto('/');
    await setup(page, true);
    await removeDemoOnRealFarm(page);
    await goTab(page, 'today');
    await page.getByTestId(open).click();
    await expect(page.getByTestId(save)).toBeVisible();
    await undoAndWaitForDemo(page);
    await expect(page.getByTestId(save)).toHaveCount(0);
    await expect(page.getByTestId('spray-open')).toBeVisible();                                      // back on Σήμερα of the Demo, not on a form
  });
}

test('Άλλα → Ρυθμίσεις keeps working: the farm picker, loading and removing the Demo and the toast do not close the settings screen', async ({ page }) => {
  await page.goto('/');
  await page.getByTestId('empty-state').locator('button').nth(1).click();                            // Demo loaded from Σήμερα
  await expect(page.getByTestId('demo-banner')).toBeVisible();
  await openSettings(page);
  await page.getByRole('button', { name: 'Το κτήμα μου' }).click();
  await expect(page.getByRole('button', { name: 'Το κτήμα μου' })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByTestId('demo-load')).toBeVisible();                                         // still on the settings screen after the picker switched the farm
  await page.getByRole('button', { name: 'Διαγραφή επίδειξης' }).click();
  await expect(page.getByTestId('toast')).toBeVisible();
  await expect(page.getByTestId('demo-load')).toBeVisible();
  await page.getByTestId('toast').getByRole('button', { name: 'Αναίρεση' }).click();
  await expect(page.getByTestId('demo-banner')).toBeVisible();
});
