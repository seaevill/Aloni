import { expect, test, type Page } from '@playwright/test';
import { iphone } from './helpers/iphone';
import { OWNER_SHEETS } from '../../src/ui/sheets';
import { openWorkerView } from './helpers/tabs';

// hata-40: the worker's screen mounts the same SheetHost as the owner's. An owner address typed on a worker's phone (a reload on «#/demo/today/sheet/job/<id>») must open nothing:
// no dose, no label cut-from date, no weather, no stock or prices. The worker stays on her own screen. Only her own bell (notices) may open.
const firstId = (page: Page, store: string) => page.evaluate((s) => new Promise<string>((res) => { const r = indexedDB.open('aloni'); r.onsuccess = () => { const q = r.result.transaction(s).objectStore(s).getAllKeys(); q.onsuccess = () => res(String(q.result[0])); }; }), store);

async function enterWorkerView(page: Page) {
  await iphone(page);
  await page.getByTestId('empty-state').locator('button').nth(1).click();
  await expect(page.getByTestId('today-counts')).toBeVisible();
  await page.locator('nav.tabs [data-tab="more"]').click();
  await openWorkerView(page);
  await expect(page.getByTestId('worker-app')).toBeVisible();
  await expect.poll(() => page.evaluate(() => new Promise<boolean>((res) => { const r = indexedDB.open('aloni'); r.onsuccess = () => { const q = r.result.transaction('settings').objectStore('settings').get('worker_view'); q.onsuccess = () => res(!!(q.result as { value?: unknown } | undefined)?.value); }; }))).toBe(true);   // the worker view is kept on this phone
}

/** «Typing the address»: the app is closed (a blank page), then started again at that address. Writing `location.hash` into the running app and reloading did not do that (q-3h):
 *  the write is a popstate, so with a sheet open it acted as Back and the typed address was gone before the reload (the «notices/owner» case tested nothing);
 *  and right after a refusal the app's late address effect (App.tsx) could strip the next typed address, so her own bell never opened (main red, 4da0867). */
async function typeAddress(page: Page, hash: string) {
  const url = page.url().split('#')[0] + hash;
  await page.addInitScript(() => { (window as unknown as { __bootHash?: string }).__bootHash ??= location.hash; });      // the address this load of the app STARTED with
  await page.goto('about:blank');
  await page.goto(url);
  expect(await page.evaluate(() => (window as unknown as { __bootHash: string }).__bootHash), 'the app was started with the typed address').toBe(hash);
}

test('worker view: an owner sheet typed into the address opens nothing, whatever its kind; the worker stays on her screen', async ({ page }) => {
  await enterWorkerView(page);
  const job = await firstId(page, 'jobs');
  const kinds = ['job', 'product', 'spray', 'crate', 'account', ...OWNER_SHEETS.filter((k) => !['job', 'product', 'spray', 'crate', 'account'].includes(k))];
  for (const kind of kinds) {
    await typeAddress(page, `#/demo/today/sheet/${kind}/${job}`);
    await expect(page.getByTestId('worker-app'), kind).toBeVisible();
    await expect(page.locator('.ds-sheet-layer'), kind).toHaveCount(0);
    await expect(page.locator('nav.tabs'), kind).toHaveCount(0);
    await expect.poll(() => page.evaluate(() => location.hash), kind).not.toContain('/sheet/');   // the address goes back to the worker's screen
  }
});

test('worker view: a kind nobody registered is also refused (deny by default), and an owner tab in the address shows the worker screen, not the tab', async ({ page }) => {
  await enterWorkerView(page);
  await typeAddress(page, '#/demo/today/sheet/zzz-new-owner-sheet/x1');
  await expect(page.getByTestId('worker-app')).toBeVisible();
  await expect(page.locator('.ds-sheet-layer')).toHaveCount(0);
  for (const tab of ['orders', 'stock', 'more', 'parcels', 'crops']) {
    await typeAddress(page, `#/demo/${tab}`);
    await expect(page.getByTestId('worker-app'), tab).toBeVisible();
    await expect(page.locator('nav.tabs'), tab).toHaveCount(0);
    await expect(page.getByTestId('open-stock'), tab).toHaveCount(0);
    await expect(page.getByTestId('open-settings'), tab).toHaveCount(0);
  }
});

test('worker view: her own bell (notices) still opens, from the button and from the address', async ({ page }) => {
  await enterWorkerView(page);
  await page.getByTestId('bell').click();
  await expect(page.getByTestId('sheet-notices')).toBeVisible();
  await page.getByTestId('sheet-close').click();
  await expect(page.locator('.ds-sheet-layer')).toHaveCount(0);
  await page.getByTestId('bell').click();
  await expect.poll(() => page.evaluate(() => location.hash)).toContain('/sheet/notices/worker-');
  await page.reload();
  await expect(page.getByTestId('sheet-notices')).toBeVisible();
});

test('worker view: the bell is HER bell: «notices/owner» and another worker\'s bell open nothing and write no owner seen-state; her own id still opens from the address', async ({ page }) => {
  await enterWorkerView(page);
  await page.getByTestId('bell').click();
  await expect.poll(() => page.evaluate(() => location.hash)).toContain('/sheet/notices/worker-');
  const own = (await page.evaluate(() => location.hash)).split('/').pop() as string;   // worker-<id>
  const others = await page.evaluate((mine) => new Promise<string[]>((res) => { const r = indexedDB.open('aloni'); r.onsuccess = () => { const q = r.result.transaction('workers').objectStore('workers').getAllKeys(); q.onsuccess = () => res((q.result as string[]).map((k) => `worker-${String(k)}`).filter((k) => k !== mine)); }; }), own);
  expect(others.length).toBeGreaterThan(0);
  const settingKeys = () => page.evaluate(() => new Promise<string[]>((res) => { const r = indexedDB.open('aloni'); r.onsuccess = () => { const q = r.result.transaction('settings').objectStore('settings').getAllKeys(); q.onsuccess = () => res((q.result as string[]).sort()); }; }));
  const before = await settingKeys();      // (the owner's own keys from the owner's Σήμερα, before the worker view, are already there)
  for (const id of ['owner', others[0] as string, 'worker-nobody']) {
    await typeAddress(page, `#/demo/today/sheet/notices/${id}`);
    await expect(page.getByTestId('worker-app'), id).toBeVisible();
    await expect(page.locator('.ds-sheet-layer'), id).toHaveCount(0);
    await expect.poll(() => page.evaluate(() => location.hash), id).not.toContain('/sheet/');
  }
  expect((await settingKeys()).filter((k) => !k.endsWith(`:${own}`))).toEqual(before.filter((k) => !k.endsWith(`:${own}`)));      // nothing else was written: the owner's «bell_open» / «bell_seen_at» and another worker's keys stay as they were (her own keys may change)
  await typeAddress(page, `#/demo/today/sheet/notices/${own}`);
  await expect(page.getByTestId('sheet-notices')).toBeVisible();
});

test('owner (not a worker): the same address still opens the sheet', async ({ page }) => {
  await iphone(page);
  await page.getByTestId('empty-state').locator('button').nth(1).click();
  await expect(page.getByTestId('today-counts')).toBeVisible();
  const job = await firstId(page, 'jobs');
  await typeAddress(page, `#/demo/today/sheet/job/${job}`);
  await expect(page.getByTestId('today-counts')).toBeVisible();
  await expect(page.locator('.ds-sheet-layer')).toHaveCount(1);
  await expect(page.locator('nav.tabs')).toBeVisible();
});
