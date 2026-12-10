import { expect, test, type Page } from '@playwright/test';
import { iphone } from './helpers/iphone';
import { openWorkerView } from './helpers/tabs';

// hata-142 (safety rule 1 spirit: unknown = the careful side): the worker's «your data» notice is a notice of acceptance, shown until she taps «Κατάλαβα». Whether she did is a device-only setting (`notice_seen_at:<worker id>`).
// When that single read was refused, the card stayed on its default «seen» (unknown = seen): drawn, but folded, so a worker who never confirmed was not shown it. Unknown now means NOT seen: the card is open. The refusal is also caught.
// Like hata-128..138 the browser refuses the read from the test side only (the app has no hook): ONLY the get of the key `notice_seen_at:…`; the rest of the settings stay readable, so the app does not fall into the start-up failure (hata-139).
test.describe.configure({ retries: 0 });   // a resilience test is never retried
test.use({ viewport: { width: 375, height: 812 }, serviceWorkers: 'block' });

const BREAK = `(() => {
  const orig = IDBObjectStore.prototype.get;
  IDBObjectStore.prototype.get = function (key) {
    if (sessionStorage.getItem('__breakNotice') === '1' && this.name === 'settings' && typeof key === 'string' && key.startsWith('notice_seen_at:')) throw new DOMException('read refused by the test', 'UnknownError');
    return orig.apply(this, arguments);
  };
})();`;

const setBreak = (page: Page, on: boolean): Promise<void> => page.evaluate((v) => (v ? sessionStorage.setItem('__breakNotice', '1') : sessionStorage.removeItem('__breakNotice')), on);
async function loadDemo(page: Page): Promise<void> {
  await page.getByTestId('empty-state').locator('button').nth(1).click();
  await expect(page.getByTestId('demo-banner')).toBeVisible();
}
async function enter(page: Page): Promise<void> {
  await page.locator('nav.tabs [data-tab="more"]').click();
  await openWorkerView(page);
  await expect(page.getByTestId('worker-data')).toBeVisible();
}
async function leaveAndEnter(page: Page): Promise<void> {
  await page.getByTestId('worker-exit').click();
  await enter(page);
}

test('control: readable and not yet confirmed → the card is open with the button', async ({ page }) => {
  await page.addInitScript(BREAK);
  const errors = await iphone(page);
  await loadDemo(page);
  await enter(page);
  await expect(page.getByTestId('worker-data')).toHaveAttribute('open', '');
  await expect(page.getByTestId('worker-data-ack')).toBeVisible();
  expect(errors).toEqual([]);
});

test('control: readable and already confirmed → the card is folded, no button', async ({ page }) => {
  await page.addInitScript(BREAK);
  const errors = await iphone(page);
  await loadDemo(page);
  await enter(page);
  await page.getByTestId('worker-data-ack').click();
  await expect(page.getByTestId('worker-data-ack')).toHaveCount(0);
  await leaveAndEnter(page);
  await expect(page.getByTestId('worker-data')).not.toHaveAttribute('open', '');
  await expect(page.getByTestId('worker-data-ack')).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('the read of notice_seen_at refused → the card is OPEN with the button (unknown = not seen), nothing uncaught', async ({ page }) => {
  await page.addInitScript(BREAK);
  const errors = await iphone(page);
  await loadDemo(page);
  await setBreak(page, true);
  await enter(page);
  await expect(page.getByTestId('worker-data')).toHaveAttribute('open', '');
  await expect(page.getByTestId('worker-data-ack')).toBeVisible();
  expect(errors).toEqual([]);
});

test('a worker who confirmed earlier sees the card open again when the read is refused (accepted), and folded once it works', async ({ page }) => {
  await page.addInitScript(BREAK);
  const errors = await iphone(page);
  await loadDemo(page);
  await enter(page);
  await page.getByTestId('worker-data-ack').click();
  await expect(page.getByTestId('worker-data-ack')).toHaveCount(0);
  await page.getByTestId('worker-exit').click();
  await setBreak(page, true);
  await enter(page);
  await expect(page.getByTestId('worker-data')).toHaveAttribute('open', '');
  await setBreak(page, false);
  await leaveAndEnter(page);
  await expect(page.getByTestId('worker-data')).not.toHaveAttribute('open', '');
  expect(errors).toEqual([]);
});

test('refused read, then «Κατάλαβα»: the card folds and the confirmation is kept once the read works again', async ({ page }) => {
  await page.addInitScript(BREAK);
  const errors = await iphone(page);
  await loadDemo(page);
  await setBreak(page, true);
  await enter(page);
  await page.getByTestId('worker-data-ack').click();
  await expect(page.getByTestId('worker-data-ack')).toHaveCount(0);
  await setBreak(page, false);
  await leaveAndEnter(page);
  await expect(page.getByTestId('worker-data')).not.toHaveAttribute('open', '');
  expect(errors).toEqual([]);
});
