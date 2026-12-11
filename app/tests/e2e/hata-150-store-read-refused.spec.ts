import { expect, test, type Page } from '@playwright/test';
import { fixClock } from './helpers/clock';
import { iphone } from './helpers/iphone';
import { openOrders, openSettings } from './helpers/tabs';
import { loadDemoAndSettle } from './helpers/demo';

// hata-150 (safety rule 1, constitution 2): Παραγγελίες reads the Κλούβες import, the destinations and the store outs ONCE for the board, the dispatch and the store block. When one of those reads is refused, the store block must do what it did before
// (main): draw its own harvest rows and say «άγνωστο» (or the number it still has) for tomorrow, never go blank. The browser refuses the read from the TEST side only (the app has no hook); a control without a refusal comes first.
test.describe.configure({ retries: 0 });
test.use({ viewport: { width: 375, height: 812 }, serviceWorkers: 'block' });

const REFUSE = (prefix: string) => `(() => {
  const orig = IDBObjectStore.prototype.get;
  IDBObjectStore.prototype.get = function (key) { if (this.name === 'settings' && sessionStorage.getItem('__refuse') === '1' && typeof key === 'string' && key.startsWith(${JSON.stringify(prefix)})) throw new DOMException('read refused by the test', 'UnknownError'); return orig.apply(this, arguments); };
})();`;

async function openStoreBlock(page: Page, prefix: string | undefined, refuse: boolean): Promise<{ rows: number; tomorrow: string; board: number; dispatch: number; empty: number }> {
  if (prefix) await page.addInitScript(REFUSE(prefix));
  await fixClock(page); await iphone(page); await openSettings(page);
  await loadDemoAndSettle(page, 'demo-season-load');
  if (refuse) { await page.evaluate(() => sessionStorage.setItem('__refuse', '1')); await page.reload(); await fixClock(page); }      // a fresh start: nothing read before is kept
  await openOrders(page);
  await expect(page.getByTestId('store-stock')).toBeVisible();
  await page.waitForTimeout(1800);   // every read has had its time (a refused one never arrives)
  const others = { board: await page.getByTestId('tomorrow-row').count(), dispatch: await page.getByTestId('dispatch-client').count(), empty: await page.getByTestId('orders-empty').count() };
  return { rows: await page.getByTestId('store-row').count(), tomorrow: (await page.getByTestId('store-tomorrow').textContent({ timeout: 2000 }).catch(() => null)) ?? '', ...others };
}

/** What the control (nothing refused) shows; the other tests are compared with it and with the old behaviour (main). */
const CONTROL = { rows: 3, tomorrow: 'Αύριο φεύγουν: 48' };
/** The board is never drawn from a refused read; the dispatch and the «no import» sentence are what main showed (measured on main: see the PR). */

test('control: nothing refused, the store block has its rows and the number for tomorrow', async ({ page }) => {
  expect(await openStoreBlock(page, undefined, false)).toMatchObject({ ...CONTROL, board: 5, dispatch: 6, empty: 0 });
});

test('the Κλούβες import is refused: the store rows are still drawn and tomorrow says «άγνωστο»', async ({ page }) => {
  const shown = await openStoreBlock(page, 'klouves_orders', true);
  expect(shown.rows).toBe(CONTROL.rows);
  expect(shown.tomorrow).toContain('άγνωστο');
  expect(shown).toMatchObject({ board: 0, dispatch: 0, empty: 1 });      // as on main: no board, no dispatch, «no import loaded»
});

test('the store outs are refused: the store rows and the number for tomorrow are still there', async ({ page }) => {
  expect(await openStoreBlock(page, 'store_out', true)).toMatchObject({ ...CONTROL, board: 0, dispatch: 6, empty: 0 });      // as on main: no board (a board without the outs would say «nothing left the store»), the dispatch still there
});
