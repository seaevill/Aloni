import { expect, test, type Page } from '@playwright/test';
import { iphone } from './helpers/iphone';
import { openWorkerView } from './helpers/tabs';

// hata-145 (hata-40 family, privacy): a phone in worker view is the owner's phone set to «Προβολή εργάτη» and handed to a worker. The stored worker view must never be erased
// by the start-up itself: App used to write «null» to it at every start, before the stored value had been read back, so a page left in that gap (closed, killed, reloaded) left «null»
// and the next start showed the OWNER screen. Like hata-128..139 the race is made from the TEST side only (the app has no hook): the browser delivers the answer of ONE read late or never.
test.describe.configure({ retries: 0 });   // a resilience test is never retried
test.use({ viewport: { width: 375, height: 812 }, serviceWorkers: 'block' });

// sessionStorage '__wvRead': 'slow' = the answer to the read of «worker_view» reaches the app 5 s late; 'never' = it never reaches it. '__wvGets' counts those reads (the page has started).
const SLOW_READ = `(() => {
  const orig = IDBObjectStore.prototype.get;
  IDBObjectStore.prototype.get = function (...a) {
    const req = orig.apply(this, a);
    const mode = sessionStorage.getItem('__wvRead');
    if (this.name === 'settings' && a[0] === 'worker_view' && mode) {
      sessionStorage.setItem('__wvGets', String(Number(sessionStorage.getItem('__wvGets') || '0') + 1));
      let h = null;
      Object.defineProperty(req, 'onsuccess', { configurable: true, get: () => h, set: (fn) => { h = fn; if (mode === 'slow') setTimeout(() => fn && fn.call(req, new Event('success')), 5000); } });
    }
    return req;
  };
})();`;

// (the test's own look at the stored value is not the app's read: the late/never answer is switched off for that one read)
const stored = (page: Page) => page.evaluate(() => new Promise<unknown>((res) => { const mode = sessionStorage.getItem('__wvRead'); sessionStorage.removeItem('__wvRead'); const r = indexedDB.open('aloni'); r.onsuccess = () => { const q = r.result.transaction('settings').objectStore('settings').get('worker_view'); q.onsuccess = () => { if (mode) sessionStorage.setItem('__wvRead', mode); res(q.result === undefined ? 'absent' : (q.result as { value?: unknown }).value); }; }; }));

async function demoPhone(page: Page, inWorkerView: boolean) {
  await page.addInitScript(SLOW_READ);
  await iphone(page);
  await page.getByTestId('empty-state').locator('button').nth(1).click();
  await expect(page.getByTestId('today-counts')).toBeVisible();
  if (!inWorkerView) return;
  await page.locator('nav.tabs [data-tab="more"]').click();
  await openWorkerView(page);
  await expect(page.getByTestId('worker-app')).toBeVisible();
  await expect.poll(() => stored(page)).toMatchObject({ id: expect.any(String) });   // the worker view is kept on this phone
}

/** A start whose read of the stored worker view is `mode`; the page is left (closed) 300 ms after that read began, the way a phone put away in a pocket does. */
async function startAndLeave(page: Page, mode: 'slow' | 'never') {
  await page.evaluate((m) => { sessionStorage.setItem('__wvRead', m); sessionStorage.setItem('__wvGets', '0'); }, mode);
  await page.reload();
  await expect.poll(() => page.evaluate(() => sessionStorage.getItem('__wvGets'))).toBe('1');
  await page.waitForTimeout(300);
}

test('a phone with a worker view: a start left before its read ends keeps the stored view, and the next start shows the WORKER screen', async ({ page }) => {
  await demoPhone(page, true);
  await startAndLeave(page, 'slow');
  await page.evaluate(() => sessionStorage.removeItem('__wvRead'));   // (the next start reads normally)
  await page.goto('about:blank');   // the page is closed inside the gap
  await page.goto('/');
  expect(await stored(page), 'the stored worker view is still there').toMatchObject({ id: expect.any(String) });
  await page.reload();
  await expect(page.getByTestId('worker-app')).toBeVisible();
  await expect(page.locator('nav.tabs')).toHaveCount(0);
  expect(await stored(page)).toMatchObject({ id: expect.any(String) });
});

test('a phone with a worker view whose read never ends: no owner screen, the error band, nothing erased', async ({ page }) => {
  await demoPhone(page, true);
  await startAndLeave(page, 'never');
  await expect(page.getByTestId('error-state')).toBeVisible();   // after the short wait: the retry band, not the owner screen
  for (const id of ['today-counts', 'demo-banner', 'spray-open', 'worker-app']) await expect(page.getByTestId(id), id).toHaveCount(0);
  await expect(page.locator('nav.tabs'), 'no owner bar').toHaveCount(0);
  expect(await stored(page), 'unknown is not the owner: nothing written').toMatchObject({ id: expect.any(String) });
});

test('control: a phone WITHOUT a worker view still opens the owner screen, even when the read is slow', async ({ page }) => {
  await demoPhone(page, false);
  await startAndLeave(page, 'slow');
  await expect(page.locator('nav.tabs')).toHaveCount(0);   // still reading (5 s): nothing is drawn yet
  await page.evaluate(() => sessionStorage.removeItem('__wvRead'));
  await page.reload();
  await expect(page.getByTestId('today-counts')).toBeVisible();
  await expect(page.locator('nav.tabs')).toBeVisible();
  await expect(page.getByTestId('worker-app')).toHaveCount(0);
});

test('turning the worker view OFF still erases it: the next start is the owner screen (and the Demo toggle still turns it on)', async ({ page }) => {
  await demoPhone(page, true);
  await page.getByTestId('worker-exit').click();
  await expect(page.locator('nav.tabs')).toBeVisible();
  await expect.poll(() => stored(page)).toBeNull();
  await page.reload();
  await expect(page.locator('nav.tabs')).toBeVisible();
  await expect(page.getByTestId('worker-app')).toHaveCount(0);
  await page.locator('nav.tabs [data-tab="more"]').click();
  await openWorkerView(page);
  await expect(page.getByTestId('worker-app')).toBeVisible();
});
