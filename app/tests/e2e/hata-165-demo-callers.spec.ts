import { expect, test, type Page } from '@playwright/test';
import { iphone } from './helpers/iphone';
import { goTab, openSettings } from './helpers/tabs';
import { loadDemoAndSettle } from './helpers/demo';
import { openWho } from './helpers/who';

test.use({ viewport: { width: 375, height: 812 } });

// hata-165 (review round 1): the other callers of serverRecordsOn also stay local on the Demo farm when 0037 is confirmed. Each test fails if that caller is given a non-Demo farm.
const idb = <T>(page: Page, store: string, op: 'count' | 'getAll' | 'getAllKeys'): Promise<T> => page.evaluate(([s, o]) => new Promise<unknown>((res) => {
  const r = indexedDB.open('aloni'); r.onsuccess = () => { const q = (r.result.transaction(s as string).objectStore(s as string) as unknown as Record<string, () => IDBRequest>)[o as string]!(); q.onsuccess = () => res(q.result); };
}), [store, op]) as Promise<T>;
const confirm0037 = (page: Page) => page.evaluate(() => new Promise<void>((ok) => { const r = indexedDB.open('aloni'); r.onsuccess = () => { const tx = r.result.transaction('settings', 'readwrite'); tx.objectStore('settings').put({ key: 'readiness', value: { migration: '0037' } }); tx.oncomplete = () => ok(); }; }));
const serverTables = async (page: Page) => ({ customers: await idb<number>(page, 'customers', 'count'), orders: await idb<number>(page, 'customer_orders', 'count'), cards: await idb<number>(page, 'worker_cards', 'count'), outbox: await idb<number>(page, 'outbox', 'count') });
async function season(page: Page) { await page.clock.setFixedTime(new Date('2026-11-26T10:00:00Z')); const errors = await iphone(page); await openSettings(page); await loadDemoAndSettle(page, 'demo-season-load'); return errors; }

test('WorkerCard on the Demo farm: the card is read from the local file, nothing is moved, no new server rows, outbox 0', async ({ page }) => {
  const errors = await season(page);
  await confirm0037(page); await page.reload();
  const before = await serverTables(page);
  await goTab(page, 'more'); await page.getByTestId('open-workers').click();
  await page.getByTestId('worker-open').first().click();
  await expect(page.getByTestId('worker-card')).toBeVisible();
  await expect(page.getByTestId('wcard-surname')).not.toHaveValue('');          // the seeded local card (a server read would be empty)
  await expect(page.getByTestId('wcard-save')).toBeVisible();                   // the read finished
  expect(await serverTables(page)).toEqual(before);
  expect((await idb<string[]>(page, 'settings', 'getAllKeys')).filter((k) => k.startsWith('owner_records_moved:'))).toEqual([]);
  expect(errors).toEqual([]);
});

test('Money on the Demo farm: the sale form still offers the Demo customers (local list)', async ({ page }) => {
  await season(page);
  await confirm0037(page); await page.reload();
  await goTab(page, 'more'); await page.getByTestId('open-money').click();
  await page.getByTestId('money-add-in').click();
  await page.getByTestId('money-cat-sale').click();
  await expect(page.getByTestId('money-customer').first()).toBeVisible();
  await expect(page.getByTestId('money-no-customers')).toHaveCount(0);
});

test('HarvestForm on the Demo farm: no destination column on the row; «Τι έγινε σήμερα» still shows the phone answer (Αποθήκη)', async ({ page }) => {
  await iphone(page);
  await page.getByTestId('empty-state').locator('button').nth(1).click();
  await expect(page.getByTestId('demo-banner').first()).toBeVisible();
  await confirm0037(page); await page.reload();
  const seen = new Set((await idb<Array<{ id: string }>>(page, 'job_harvest', 'getAll')).map((r) => r.id));
  await page.getByTestId('harvest-open').click();
  const chips = page.getByTestId('harvest-chip'); await expect(chips.first()).toBeVisible();
  for (let i = 0, n = await chips.count(); i < n; i += 1) {
    await chips.nth(i).click();
    if ((await page.getByTestId('harvest-blocked').count()) > 0) continue;
    await page.getByTestId('harvest-more').first().click();
    await page.getByTestId('harvest-cutby-option').first().click();
    await page.getByTestId('harvest-dest-store').click();
    await page.getByTestId('harvest-save').click();
    await expect(page.getByTestId('harvest-saved')).toBeVisible();
    break;
  }
  const added = (await idb<Array<Record<string, unknown>>>(page, 'job_harvest', 'getAll')).filter((r) => !seen.has(String(r.id)));
  expect(added.length).toBe(1);
  expect('destination' in added[0]!).toBe(false);
  expect(await idb<number>(page, 'outbox', 'count')).toBe(0);
  await goTab(page, 'today'); await openWho(page);
  await expect(page.getByTestId('today-done-row').filter({ hasText: 'Συγκομιδή' }).first()).toContainText('Αποθήκη');
});
