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

/** The four blocks of the Παραγγελίες tab, one shown at a time (op-4/op-4b): the chips' testids are `orders-nav-<section>`.
 * loads = the day's loads (the opening block) · dispatch = «Πελάτες» row + dispatch per client · store = the 7-day crates tile + the harvest in the store · klouves = the Κλούβες import, the mapping and the crops. */
export type OrdersSection = 'loads' | 'dispatch' | 'store' | 'klouves';

/** Παραγγελίες is the fifth tab of the owner's bar (dv-11). It opens on the loads; pass a section to go on to another block of it (one more tap, the same one a person makes). The chip is tapped for every section, so the call always ends on the block it names. */
export async function openOrders(page: Page, section: OrdersSection = 'loads'): Promise<void> {
  await page.locator('nav.tabs [data-tab="orders"]').click();
  await page.getByTestId(`orders-nav-${section}`).click();   // also «loads»: a test that is already on the tab (on another block) comes back to the block it names
}

/** The chip row of an already open Παραγγελίες tab (a test that went there by another route, or came back to it). */
export const showOrdersSection = (page: Page, section: OrdersSection): Promise<void> => page.getByTestId(`orders-nav-${section}`).click();

/** Πελάτες is a row on the Παραγγελίες tab (dv-11). q-2t: the tab is drawn short and grows in stages (the loads, the store, the crates tile, each read from the phone's database), pushing the row down by hundreds of px for ~350 ms.
 * A press that was in flight when it moved (WebKit CI, #1112) got its release on the tile that slid under the finger: the click went to their common ancestor, the row never opened and `customer-add` was never drawn.
 * The row is tapped only once it has stopped moving (the same wait as hata-109); the tap itself is the same. */
export async function openCustomers(page: Page): Promise<void> {
  await openOrders(page, 'dispatch');
  await settleLayout(page, 'open-customers');
  await page.getByTestId('open-customers').click();
}
