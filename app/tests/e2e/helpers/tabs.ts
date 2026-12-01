import type { Page } from '@playwright/test';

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

/** Παραγγελίες is the fifth tab of the owner's bar (dv-11): the loads, the dispatch, the store and the crates of the week are on it. */
export const openOrders = (page: Page): Promise<void> => page.locator('nav.tabs [data-tab="orders"]').click();

/** Πελάτες is a row on the Παραγγελίες tab (dv-11). */
export async function openCustomers(page: Page): Promise<void> {
  await openOrders(page);
  await page.getByTestId('open-customers').click();
}
