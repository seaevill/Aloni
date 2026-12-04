import { expect, test, type Page } from '@playwright/test';
import { fixClock } from './helpers/clock';
import { iphone } from './helpers/iphone';
import { openSettings } from './helpers/tabs';
import { loadDemoAndSettle } from './helpers/demo';

// hata-139 (safety rules 1 and 4): the phone's settings table holds which farm was open (ui_state), the worker view, the role, the last backup. When it could not be READ at start-up the app drew itself anyway, did not know the farm,
// fell back to «Το κτήμα μου» and showed the first-run screen («Τι είναι το Αλώνι», «Προσθέστε χωράφι»): the farm looked new and empty, the Demo data looked lost, and anything saved then would have gone to the wrong farm.
// Like hata-128..138 the browser refuses every read of ONE table, from the test side only (the app has no hook). The existing error band + «Δοκιμή ξανά» must stop the app; nothing can be recorded; no uncaught page error.
test.describe.configure({ retries: 0 });   // a resilience test is never retried
test.use({ viewport: { width: 375, height: 812 }, serviceWorkers: 'block' });

const BREAK = (table: string) => `(() => {
  const bad = (self) => { const n = (self.objectStore ? self.objectStore.name : self.name); if (sessionStorage.getItem('__breakRead') === '1' && n === ${JSON.stringify(table)}) throw new DOMException('read refused by the test', 'UnknownError'); };
  for (const [proto, names] of [[IDBIndex.prototype, ['getAll', 'openCursor', 'openKeyCursor', 'get', 'count']], [IDBObjectStore.prototype, ['getAll', 'openCursor', 'get', 'count']]]) {
    for (const m of names) { const orig = proto[m]; proto[m] = function (...a) { bad(this); return orig.apply(this, a); }; }
  }
})();`;

async function demoThenBroken(page: Page, table = 'settings'): Promise<{ errors: string[]; url: string }> {
  await page.addInitScript(BREAK(table));
  await fixClock(page);
  const errors = await iphone(page);
  await openSettings(page);
  await loadDemoAndSettle(page, 'demo-season-load');
  await page.evaluate(() => sessionStorage.setItem('__breakRead', '1'));
  const url = page.url();
  await page.goto('about:blank');   // the OLD document (the Demo page) is left first: its own background reads hit the refused table too and are not the start-up under test
  errors.length = 0;   // only what the NEW, booting document does counts
  return { errors, url };
}
const stopped = async (page: Page): Promise<void> => {
  await expect(page.getByTestId('error-state')).toBeVisible();
  for (const id of ['welcome', 'onboarding', 'empty-state', 'spray-open', 'harvest-open', 'quick-open', 'history-open', 'demo-banner', 'today-farm']) await expect(page.getByTestId(id), id + ' must not be drawn for a farm that is not known').toHaveCount(0);
  await expect(page.locator('nav.tabs'), 'no bottom bar: every tab can record something').toHaveCount(0);
  await expect(page.getByText('Προσθέστε χωράφι')).toHaveCount(0);
};

test('control: with the settings readable the reload comes back to the Demo farm and its record buttons', async ({ page }) => {
  const { url } = await demoThenBroken(page);
  await page.goto(url);
  await page.evaluate(() => sessionStorage.removeItem('__breakRead'));
  await page.reload();
  await expect(page.getByTestId('demo-banner')).toBeVisible();
  await expect(page.getByTestId('spray-open')).toBeVisible();
  await expect(page.getByTestId('error-state')).toHaveCount(0);
});

test('reload with the address (#/demo/today): settings unreadable → the error band only, no first-run screen, no record button', async ({ page }) => {
  const { errors, url } = await demoThenBroken(page);
  await page.goto(url);
  await stopped(page);
  expect(errors, 'no uncaught page error').toEqual([]);
});

test('opened without an address (home-screen start): settings unreadable → the same', async ({ page }) => {
  const { errors } = await demoThenBroken(page);
  await page.goto('/');
  await stopped(page);
  expect(errors, 'no uncaught page error').toEqual([]);
});

test('«Δοκιμή ξανά» reads again: once the settings answer the app opens on the Demo farm it was on, with nothing lost', async ({ page }) => {
  await demoThenBroken(page);
  await page.goto('/');
  await stopped(page);
  await page.evaluate(() => sessionStorage.removeItem('__breakRead'));
  await page.getByTestId('error-state').getByRole('button').click();
  await expect(page.getByTestId('error-state')).toHaveCount(0);
  await expect(page.getByTestId('demo-banner')).toBeVisible();
  await expect(page.getByTestId('spray-open')).toBeVisible();
  await expect(page.getByTestId('welcome')).toHaveCount(0);
});

test('the farm that was open is not overwritten by the failed start: after the retry a plain reload still opens the Demo farm', async ({ page }) => {
  await demoThenBroken(page);
  await page.goto('/');
  await stopped(page);
  await page.evaluate(() => sessionStorage.removeItem('__breakRead'));
  await page.reload();
  await expect(page.getByTestId('demo-banner')).toBeVisible();
});

test('the farms table unreadable is the same: no new «Το κτήμα μου» is made up, the error band stops the app, the retry brings the Demo farm back', async ({ page }) => {
  const { errors } = await demoThenBroken(page, 'farms');
  await page.goto('/');
  await stopped(page);
  expect(errors, 'no uncaught page error').toEqual([]);
  await page.evaluate(() => sessionStorage.removeItem('__breakRead'));
  await page.getByTestId('error-state').getByRole('button').click();
  await expect(page.getByTestId('demo-banner')).toBeVisible();
});
