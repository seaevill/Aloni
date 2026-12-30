import { expect, test, type Page } from '@playwright/test';
import { iphone } from './helpers/iphone';
import { setup } from './helpers/farm';
import { goTab } from './helpers/tabs';
import { rowsOf } from './helpers/refuse-write';

// hata-187d: the card lists 5 records, newest day first. A record saved (or brought back by «Αναίρεση») with an older day than those 5 was stored but not listed, as if it had been lost.
test.use({ viewport: { width: 375, height: 667 }, serviceWorkers: 'block' });

const confirmServer = (page: Page): Promise<void> => page.evaluate(() => new Promise<void>((ok) => { const r = indexedDB.open('aloni'); r.onsuccess = () => { const tx = r.result.transaction('settings', 'readwrite'); tx.objectStore('settings').put({ key: 'readiness', value: { migration: '0042' } }); tx.oncomplete = () => ok(); }; }));

async function fieldPage(page: Page, server: boolean): Promise<string[]> {
  const errors = await iphone(page);
  await setup(page, true);
  if (server) { await confirmServer(page); await page.reload(); }
  await goTab(page, 'parcels');
  await page.getByTestId('parcel-open').first().click();
  return errors;
}
async function add(page: Page, name: string, day?: string): Promise<void> {
  const card = page.getByTestId('fieldwork');
  await card.getByTestId('work-add-fertilise').click();
  if (day !== undefined) await card.getByTestId('work-day').fill(day);
  await card.getByTestId('work-nform').fill(name);
  await card.getByTestId('work-save').click();
  await expect(card.getByTestId('work-form')).toHaveCount(0);
}
const names = async (page: Page): Promise<string[]> => (await page.getByTestId('fieldwork').getByTestId('work-item').allInnerTexts()).map((s) => /τύπος-\w+/.exec(s)?.[0] ?? '?');
const undo = (page: Page) => page.getByTestId('toast').getByRole('button', { name: 'Αναίρεση' }).click();
const removeAt = (page: Page, n: number) => page.getByTestId('fieldwork').getByTestId('work-remove').nth(n).click();
const newest = [5, 4, 3, 2].map((n) => `τύπος-${n}`);

for (const server of [false, true]) {
  const mode = server ? 'server records' : 'phone records';
  test(`${mode}: a back-dated record is listed after saving, and again after «Διαγραφή» → «Αναίρεση»`, async ({ page }) => {
    const errors = await fieldPage(page, server);
    for (let n = 1; n <= 5; n++) await add(page, `τύπος-${n}`);
    await add(page, 'τύπος-old', '2025-01-05');
    await expect.poll(() => names(page)).toEqual([...newest, 'τύπος-old']);        // still 5 rows, in day order; the oldest of today gives up its place
    await removeAt(page, 4);
    await expect.poll(() => names(page)).toEqual([...newest, 'τύπος-1']);             // removed: nothing of it stays listed
    await undo(page);
    await expect.poll(() => names(page)).toEqual([...newest, 'τύπος-old']);
    await page.goto('about:blank'); expect(errors).toEqual([]);
  });
}

// The order itself, with server records on: the undo adds a NEW row (the tombstone is never lifted), and that row is the latest entry, so it is first of its day.
test('server records: a record brought back by «Αναίρεση» is listed first of its day', async ({ page }) => {
  await fieldPage(page, true);
  for (let n = 1; n <= 3; n++) await add(page, `τύπος-${n}`);
  await expect.poll(() => names(page)).toEqual(['τύπος-3', 'τύπος-2', 'τύπος-1']);
  await removeAt(page, 2);
  await expect.poll(() => names(page)).toEqual(['τύπος-3', 'τύπος-2']);
  await undo(page);
  await expect.poll(() => names(page)).toEqual(['τύπος-1', 'τύπος-3', 'τύπος-2']);
  const rows = await rowsOf<{ n_form: string; deleted_at: string | null }>(page, 'field_work');
  expect(rows.filter((r) => r.n_form === 'τύπος-1').map((r) => Boolean(r.deleted_at)).sort()).toEqual([false, true]);
});
