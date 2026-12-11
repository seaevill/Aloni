import type { Page } from '@playwright/test';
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

/** The four blocks the Παραγγελίες tab can show one at a time (op-4b): the chip testids are `orders-nav-<section>`.
 * loads = the day's loads · dispatch = «Πελάτες» row + dispatch per client · store = the 7-day crates tile + the harvest in the store · klouves = the Κλούβες import, the mapping and the crops.
 * While the tab has no chip row (it shows every block at once) the section is where the test already is, and the helpers below touch nothing more: the same spec runs on both layouts. */
export type OrdersSection = 'loads' | 'dispatch' | 'store' | 'klouves';

/** Taps the chip of a section when the open Παραγγελίες tab has a chip row; does nothing when it has none. The chip row is drawn with the tab (same component), so once `orders-tab` is there its absence is final. */
export async function showOrdersSection(page: Page, section: OrdersSection): Promise<void> {
  await page.getByTestId('orders-tab').waitFor();
  const chip = page.getByTestId(`orders-nav-${section}`);
  if ((await chip.count()) > 0) await chip.click();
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
