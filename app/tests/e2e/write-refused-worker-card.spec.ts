import { expect, test, type Page } from '@playwright/test';
import { iphone } from './helpers/iphone';
import { setup } from './helpers/farm';
import { goTab } from './helpers/tabs';
import { REFUSE_WRITE, refuseWrite, rowsOf } from './helpers/refuse-write';

// hata-143g: archiving a worker is TWO things (the worker row, and erasing the card: surname + phone). If only the second write was refused the worker was archived but the surname and phone stayed behind (and a retry
// found the local key already gone, so the Undo could not bring the local values back). Now both happen together or neither does. The refusal comes from the test side only (no app hook): ONLY puts/adds into
// `worker_cards` are refused; reads stay open. A resilience test is never retried.
test.describe.configure({ retries: 0 });
test.use({ viewport: { width: 375, height: 812 } });

const SURNAME = 'Παπαδόπουλος'; const PHONE = '6911111111';
type Card = { surname?: string | null; phone?: string | null; deleted_at?: unknown };
type Wk = { deleted_at?: unknown };
const localKeys = (page: Page): Promise<string[]> => page.evaluate(() => new Promise<string[]>((res) => {
  const o = indexedDB.open('aloni');
  o.onsuccess = () => { const r = o.result.transaction('settings').objectStore('settings').getAllKeys(); r.onsuccess = () => { o.result.close(); res((r.result as string[]).filter((k) => k.startsWith('worker_card:'))); }; };
}));
const outboxCount = async (page: Page): Promise<number> => (await rowsOf(page, 'outbox')).length;

test('worker archive: a refused card erase archives NOTHING (worker and card stay together); the next tap does both; Αναίρεση restores both', async ({ page }) => {
  await page.addInitScript(REFUSE_WRITE);
  const errors = await iphone(page);
  await setup(page, false);
  await goTab(page, 'more');
  await page.getByTestId('open-workers').click();
  await expect(page.getByTestId('worker')).toHaveCount(1);   // the farm setup already has one roster worker
  await page.getByTestId('worker-open').first().click();
  const card = page.getByTestId('worker-card');
  await card.getByTestId('wcard-surname').fill(SURNAME);
  await card.getByTestId('wcard-phone').fill(PHONE);
  await card.getByTestId('wcard-save').click();
  await expect(card.getByTestId('wcard-saved')).toBeVisible();
  await card.getByTestId('sheet-close').click();
  // offline the card lives in the phone's local settings; once the server has the owner's records it is a `worker_cards` row as well. Seed that row from the test side (fictional values) so both stores hold the card.
  await page.evaluate(([surname, phone]) => new Promise<void>((res) => {
    const o = indexedDB.open('aloni');
    o.onsuccess = () => {
      const tx = o.result.transaction(['workers', 'worker_cards'], 'readwrite');
      tx.objectStore('workers').getAll().onsuccess = (e) => {
        const w = (e.target as IDBRequest<Array<{ id: string; farm_id: string }>>).result[0]!;
        tx.objectStore('worker_cards').put({ id: 'seed-card', farm_id: w.farm_id, worker_id: w.id, surname, phone, created_at: '2026-12-01T10:00:00.000Z', updated_at: '2026-12-01T10:00:00.000Z', deleted_at: null });
      };
      tx.oncomplete = () => { o.result.close(); res(); };
    };
  }), [SURNAME, PHONE]);
  const liveCards = async () => (await rowsOf<Card>(page, 'worker_cards')).filter((c) => !c.deleted_at && c.surname === SURNAME && c.phone === PHONE).length;
  const archivedWorkers = async () => (await rowsOf<Wk>(page, 'workers')).filter((w) => w.deleted_at).length;
  expect(await liveCards()).toBe(1);
  expect(await localKeys(page)).toHaveLength(1);
  const ops = await outboxCount(page);

  // 1. only worker_cards refused: the worker is NOT archived, the card is intact, an error shows, nothing was queued
  await refuseWrite(page, { store: 'worker_cards' });
  const archive = page.getByTestId('worker-archive');
  await archive.click();
  await expect(page.getByTestId('save-failed')).toBeVisible();
  await expect(page.getByTestId('worker')).toHaveCount(1);
  await expect(archive).toBeEnabled();
  expect(await archivedWorkers()).toBe(0);
  expect(await liveCards()).toBe(1);
  expect(await localKeys(page)).toHaveLength(1);
  expect(await outboxCount(page)).toBe(ops);
  // a second refused tap changes nothing either
  await archive.click();
  await expect(page.getByTestId('save-failed')).toBeVisible();
  expect(await archivedWorkers()).toBe(0);
  expect(await liveCards()).toBe(1);
  expect(await localKeys(page)).toHaveLength(1);
  expect(await outboxCount(page)).toBe(ops);

  // 2. allowed: the worker is archived and the card erased, together
  await refuseWrite(page, undefined);
  await archive.click();
  await expect(page.getByTestId('worker')).toHaveCount(0);
  expect(await archivedWorkers()).toBe(1);
  expect(await liveCards()).toBe(0);
  expect((await rowsOf<Card>(page, 'worker_cards')).every((c) => c.surname == null && c.phone == null)).toBe(true);
  expect(await localKeys(page)).toHaveLength(0);

  // 3. Αναίρεση: the worker and the card values (stored row AND the local key) come back
  await page.getByTestId('toast').getByRole('button', { name: 'Αναίρεση' }).click();
  await expect(page.getByTestId('worker')).toHaveCount(1);
  expect(await archivedWorkers()).toBe(0);
  expect(await liveCards()).toBe(1);
  expect(await localKeys(page)).toHaveLength(1);
  await page.getByTestId('worker-open').first().click();
  await expect(page.getByTestId('wcard-surname')).toHaveValue(SURNAME);
  await expect(page.getByTestId('wcard-phone')).toHaveValue(PHONE);
  await page.goto('about:blank');
  expect(errors).toEqual([]);
});
