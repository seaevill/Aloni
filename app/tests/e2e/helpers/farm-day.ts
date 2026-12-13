import { expect, type Locator, type Page } from '@playwright/test';
import { fixClock, installClock } from './clock';
import { loadDemoAndSettle } from './demo';
import { iphone } from './iphone';
import { goTab, openCustomers, openOrders, openSettings, showOrdersSection } from './tabs';
import { tapSettled } from './settle';

// op-6: the shared steps of the «farm day» spec (farm-day.spec.ts). Everything runs in the Demo farm of the app (fictional data, no server, fixed clock, a fresh browser profile per test).

/** The Demo (classic «Φόρτωση επίδειξης») at the fixed clock (2026-11-20, 12:30 Athens), loaded and settled on Σήμερα. `running` = a clock that ticks from the same instant (only the worker's 10 s hold needs `fastForward`). */
export async function openDemoDay(page: Page, clock: 'fixed' | 'running' = 'fixed'): Promise<string[]> {
  if (clock === 'fixed') await fixClock(page); else await installClock(page);
  const errors = await iphone(page);
  await openSettings(page);
  await loadDemoAndSettle(page);
  return errors;
}

/** One spray from Σήμερα. The Demo's label for (crop, product) is checked first, so the test knows what it is looking at: signed = «Ίδια με την ετικέτα» copies the dose; unsigned = the same dose is typed by hand. */
export async function sprayOnce(page: Page, planting: string, product: string, label: { signed: true } | { signed: false; dose: string; unit: string }): Promise<void> {
  await tapSettled(page, 'spray-open');
  await page.getByRole('button', { name: planting, exact: true }).click();
  await page.getByRole('button', { name: product, exact: true }).click();
  await page.getByRole('button', { name: 'Γιώργος', exact: true }).click();
  await page.getByTestId('startchip.h1').click();
  if (label.signed) {
    await expect(page.getByTestId('spray-label')).toContainText('Υπογραφή γεωπόνου:');
    await page.getByTestId('spray-dose-same').click();
  } else {
    await expect(page.getByTestId('spray-label')).toContainText('Χωρίς υπογραφή γεωπόνου');
    await expect(page.getByTestId('spray-dose-same')).toHaveCount(0);
    await page.getByTestId('spray-dose').fill(label.dose);
    await page.getByTestId('spray-units').getByRole('button', { name: label.unit, exact: true }).click();
  }
  await page.getByTestId('spray-save').click();
  await expect(page.getByTestId('spray-saved')).toBeVisible();
}

/** One cut from Σήμερα, by parcel and crop name (the chips are grouped under the parcel's name). `where` is the harvest destination tile. */
export async function harvestOnce(page: Page, parcel: string, crop: string, crates: number, where: 'store' | 'dispatch'): Promise<void> {
  await tapSettled(page, 'harvest-open');
  await chipIn(page, parcel, crop).click();
  await page.getByTestId('harvest-crates').fill(String(crates));
  await page.getByTestId('harvest-cutby-option').first().click();
  await page.getByTestId(`harvest-dest-${where}`).click();
  await page.getByTestId('harvest-save').click();
  await expect(page.getByTestId('harvest-saved')).toBeVisible();
}

/** The harvest chip of a crop in a parcel: under the parcel's heading (a free planting), or, in the list below the free ones (rk-5), the chip that names the field itself («Σπανάκι · Κάτω Κάμπος»). */
export const chipIn = (page: Page, parcel: string, crop: string): Locator =>
  page.locator('main div').filter({ has: page.locator(`> h3:text-is("${parcel}")`) }).getByTestId('harvest-chip').filter({ hasText: crop })
    .or(page.getByTestId('harvest-chip').filter({ hasText: `${crop} · ${parcel}` }));

/** Πελάτες: a new customer with ONE order of `crates` of a crop for the day the form offers (tomorrow). One customer, one order: no twin of it exists anywhere. */
export async function typeOrder(page: Page, customer: string, cropSlug: string, crates: number): Promise<void> {
  await goTab(page, 'more');
  await openCustomers(page);
  await page.getByTestId('customer-add').click();
  await page.getByTestId('customer-name').fill(customer);
  await page.getByTestId('customer-save').click();
  await page.getByTestId('customer').filter({ hasText: customer }).click();
  await page.getByTestId(`order-crop-${cropSlug}`).click();
  await page.getByTestId('order-crates').fill(String(crates));
  await page.getByTestId('order-save').click();
  await expect(page.getByTestId('order-saved')).toBeVisible();
}

/** Παραγγελίες with the board drawn: the loads board is drawn from the same import as the store and the tile, in stages (q-2y), so wait for the board's own cards and, while the tab shows every block at once, the tile's number.
 * When the tab shows one block at a time the tile is in another block; `tile7` goes there and back. */
export async function ordersTab(page: Page): Promise<void> {
  await openOrders(page);
  await expect(page.getByTestId('tomorrow-row').first()).toBeVisible();
  if ((await page.getByTestId('orders-nav').count()) === 0) await expect(page.getByTestId('today-cut7-big')).toContainText(/\d/);
}

/** The board card of a crop on Παραγγελίες. */
export const boardRow = (page: Page, crop: string): Locator => page.getByTestId('loads-panel').getByTestId('tomorrow-row').filter({ hasText: crop });

/** The crates tile «Κλούβες που κόπηκαν, 7 ημέρες» as a number. */
export async function tile7(page: Page): Promise<number> {
  await showOrdersSection(page, 'store');   // with one block at a time the tile sits in the store block: the read goes there and comes back to the loads, where the board is (no chip row: both calls do nothing)
  await expect(page.getByTestId('today-cut7-big')).toContainText(/\d/);
  const text = await page.getByTestId('today-cut7-big').innerText();
  await showOrdersSection(page, 'loads');
  return Number(text.match(/(\d+)\s*$/m)?.[1] ?? NaN);
}

/** The crates a crop shows in the crop list's «7 ημέρες» stat. */
export const listCrates7 = (page: Page, crop: string): Locator => page.getByTestId('crop-open').filter({ hasText: crop }).getByTestId('crop-crates7').locator('strong');

/** The Demo has no archive button (PlantingSheet shows it only outside the Demo), so the test writes what the button writes: `archived()` = `deleted_at` + `updated_at` on the planting row. Straight into the phone's database; nothing is queued for sync. */
export async function archivePlanting(page: Page, parcel: string, cropSlug: string): Promise<void> {
  const done = await page.evaluate(async ([parcelName, slug]) => {
    const db: IDBDatabase = await new Promise((ok, no) => { const o = indexedDB.open('aloni'); o.onsuccess = () => ok(o.result); o.onerror = () => no(o.error); });
    const all = (s: string) => new Promise<Array<Record<string, unknown>>>((ok) => { const q = db.transaction(s).objectStore(s).getAll(); q.onsuccess = () => ok(q.result as Array<Record<string, unknown>>); });
    const [pl, pa, cr] = [await all('plantings'), await all('parcels'), await all('crops')];       // three reads, then ONE write in its own transaction
    const parcelId = pa.find((x) => x.name === parcelName)?.id; const cropId = cr.find((x) => x.slug === slug)?.id;
    const row = pl.find((x) => x.parcel_id === parcelId && x.crop_id === cropId && !x.deleted_at);
    if (!row) { db.close(); return false; }
    const now = new Date().toISOString();
    await new Promise<void>((ok) => { const tx = db.transaction('plantings', 'readwrite'); tx.objectStore('plantings').put({ ...row, deleted_at: now, updated_at: now }); tx.oncomplete = () => ok(); });
    db.close();
    return true;
  }, [parcel, cropSlug] as const);
  expect(done, `the Demo has a live ${cropSlug} planting on ${parcel}`).toBe(true);
}
