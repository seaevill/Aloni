import { readFileSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';
import { iphone } from './helpers/iphone';
import { openSettings } from './helpers/tabs';

// ev-56 (second audit A04, D-07), the phone's side: a damaged or incomplete backup file is refused with a plain message and the phone keeps EXACTLY what it had. Synthetic data only (the fictional «Test Person»).
test.use({ viewport: { width: 375, height: 812 } });

/** Every store of the phone's database as text (the queue, the settings, all records), read straight from IndexedDB. The phone's own device/actor ids are left out: they are made on first use and are not data. */
const everything = (page: Page) => page.evaluate(() => new Promise<Record<string, string[]>>((ok, bad) => {
  const o = indexedDB.open('aloni'); o.onerror = () => bad(new Error('open'));
  o.onsuccess = () => {
    const db = o.result; const names = [...db.objectStoreNames]; const tx = db.transaction(names, 'readonly'); const out: Record<string, string[]> = {};
    for (const n of names) { const r = tx.objectStore(n).getAll(); r.onsuccess = () => { out[n] = (r.result as Array<{ key?: string }>).filter((x) => !(n === 'settings' && (x.key === 'device_id' || x.key === 'actor_id'))).map((x) => JSON.stringify(x)).sort(); }; }
    tx.oncomplete = () => { db.close(); ok(out); }; tx.onerror = () => bad(new Error('tx'));
  };
}));

test('damaged and incomplete backup files are refused and change nothing; the real file still restores afterwards', async ({ page }) => {
  await iphone(page);
  // real data on the phone: the data controller's details (a saved record, queued for the server)
  await page.locator('nav.tabs [data-tab="more"]').click();
  await page.getByTestId('open-info').click();
  const inputs = page.locator('input.input');
  await inputs.nth(0).fill('Test Person'); await inputs.nth(1).fill('Test street 1'); await inputs.nth(2).fill('+30 000 0000000');
  await page.getByRole('button', { name: 'Αποθήκευση' }).click();
  await expect(page.getByTestId('sync-chip')).toContainText('Αποθηκεύτηκε στο τηλέφωνο');
  await page.getByRole('button', { name: 'Επιστροφή' }).click();
  await page.getByTestId('open-settings').click();

  // the real backup file, exactly as the app makes it
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Εξαγωγή αντιγράφου' }).click();
  const path = test.info().outputPath('real-backup.json');
  await (await download).saveAs(path);
  await page.getByTestId('backup-confirm-yes').click();
  const real = readFileSync(path, 'utf8');
  const asJson = JSON.parse(real) as Record<string, unknown>;
  const without = (key: string): string => { const { [key]: _gone, ...rest } = asJson; return JSON.stringify(rest); };

  const before = await everything(page);
  expect(before.settings!.length).toBeGreaterThan(0); expect(before.outbox!.length).toBeGreaterThan(0);

  // the damaged files: [what is wrong, the file, the words the app must say]
  const damaged: Array<[string, string, string]> = [
    ['cut off half-way', real.slice(0, Math.floor(real.length / 2)), 'δεν είναι αντίγραφο'],
    ['empty', '', 'δεν είναι αντίγραφο'],
    ['the list of tables is missing', without('tables'), 'δεν είναι αντίγραφο'],
    ['the farm is missing', without('farm'), 'δεν είναι αντίγραφο'],
    ['from another version of the app', JSON.stringify({ ...asJson, version: 99 }), 'άλλη έκδοση'],
    ['a table this app does not have', JSON.stringify({ ...asJson, tables: { ...(asJson.tables as object), not_a_table: [{ id: 'z', farm_id: (asJson.farm as { id: string }).id }] } }), 'Κάτι πήγε στραβά'],
  ];
  for (const [what, file, words] of damaged) {
    await page.locator('input[type=file]').setInputFiles({ name: 'aloni-backup.json', mimeType: 'application/json', buffer: Buffer.from(file) });
    await expect(page.getByTestId('backup-msg'), what).toContainText(words);
    await expect(page.getByTestId('backup-msg'), what).not.toContainText('Έγινε επαναφορά');
    expect(await everything(page), `${what}: the phone must be exactly as it was`).toEqual(before);
  }

  // and the real file is still accepted, and still changes nothing (every record is already here)
  await page.locator('input[type=file]').setInputFiles({ name: 'aloni-backup.json', mimeType: 'application/json', buffer: Buffer.from(real) });
  await expect(page.getByTestId('backup-msg')).toContainText('Έγινε επαναφορά');
  await expect(page.getByTestId('backup-msg')).toContainText('0 νέες εγγραφές');
  expect(await everything(page)).toEqual(before);
});
