import { expect, type Page } from '@playwright/test';
import { settleLayout } from './settle';

/** Αποθήκη is not in the bottom bar (is-7): it opens from the Άλλα menu. */
export async function openStock(page: Page): Promise<void> {
  await page.locator('nav.tabs [data-tab="more"]').click();
  await page.getByTestId('open-stock').click();
}

/** Any bottom-bar tab; «stock» goes through Άλλα. */
export const goTab = (page: Page, id: string): Promise<void> => (id === 'stock' ? openStock(page) : page.locator(`nav.tabs [data-tab="${id}"]`).click());

/** The settings block (screen, Demo, sign-in, backup, notifications) is its own screen under Άλλα (is-9): open it. */
export async function openSettings(page: Page): Promise<void> {
  await page.locator('nav.tabs [data-tab="more"]').click();
  await page.getByTestId('open-settings').click();
}

/** The Demo-only «Προβολή εργάτη» row opens the worker's screen. Starts on the Άλλα menu (the caller has tapped the Άλλα tab); the row is in Ρυθμίσεις και σύνδεση (dv-11b), and this is the one place that knows it. */
export async function openWorkerView(page: Page): Promise<void> {
  await page.getByTestId('open-settings').click();
  await page.getByTestId('open-worker-view').click();
}

/** The four blocks of the Παραγγελίες tab (rk-2). loads = the board of crops · dispatch = the day per client and the Πελάτες button: both are on the MAIN view. store = the page «Συγκομιδή στην αποθήκη» (the harvest in the store + the crates of 7 days) and klouves = the page «Διαθέσιμες κλούβες»
 * (the import, the per-crop table, the mapping): each opens from a row at the bottom of the main view (`orders-nav-store`, `orders-nav-klouves`) and has a back bar (`orders-sub-back`). */
export type OrdersSection = 'loads' | 'dispatch' | 'store' | 'klouves';

/** Ends on the section it names: the main view for loads and dispatch (a sub page is left by its back button, which is what a person taps), the row's page for store and klouves (the page that is open is left first). */
export async function showOrdersSection(page: Page, section: OrdersSection): Promise<void> {
  await page.getByTestId('orders-tab').waitFor();
  const back = page.getByTestId('orders-sub-back');
  if ((await back.count()) > 0) { await back.click({ timeout: 3_000 }).catch(() => undefined); await expect(back).toHaveCount(0); }      // the page must be gone before the next step looks for its own button. A tap on the Παραγγελίες tab while a page is open also closes it, a moment after the helper saw the button: the click then finds nothing to press, and only a back button that is STILL there fails the check
  if (section === 'loads' || section === 'dispatch') return;
  await page.getByTestId(`orders-nav-${section}`).click();
}

/** Παραγγελίες is the fifth tab of the owner's bar (dv-11): the loads, the dispatch, the store and the crates of the week are on it. A section goes on to that block when the tab shows one block at a time (one more tap, the one a person makes); the call then always ends on the block it names. */
export async function openOrders(page: Page, section: OrdersSection = 'loads'): Promise<void> {
  await page.locator('nav.tabs [data-tab="orders"]').click();
  await showOrdersSection(page, section);
}

/** Πελάτες is a row on the Παραγγελίες tab (dv-11). q-2t: the tab is drawn short and grows in stages (the loads, the store, the crates tile, each read from the phone's database), pushing the row down by hundreds of px for ~350 ms.
 * A press that was in flight when it moved (WebKit CI, #1112) got its release on the tile that slid under the finger: the click went to their common ancestor, the row never opened and `customer-add` was never drawn.
 * The row is tapped only once it has stopped moving (the same wait as hata-109); the tap itself is the same. */
export async function openCustomers(page: Page): Promise<void> {
  await openOrders(page, 'dispatch');
  await settleLayout(page, 'open-customers');
  await page.getByTestId('open-customers').click();
}
