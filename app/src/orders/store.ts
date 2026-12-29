import type { AppDB } from '../db/schema';
import { delLocal, putLocal } from '../repo';
import type { KlouvesOrders } from './klouves';
import { addCustomerOrder, cancelLocalOrder, correctLocalOrder, keepOwnLines, type AddOrderResult, type CustomerOrderInput, type LocalLine } from './customers';
import { serverRecordsOn } from '../owner-records/mode';
import { moveLocalOwnerRecords, unmovedCustomers } from '../owner-records/migrate';
import { athensDayOf, nextDay } from './tomorrow';

// The Κλούβες import and the crop map belong to ONE farm (T5, 2026-11-19, safety rule 4): a real client list never shows up in the demo and a demo sample never in the real farm.
const ORDERS = 'klouves_orders'; const MAP = 'klouves_cropmap';
export const ordersKey = (farmId: string): string => `${ORDERS}:${farmId}`;
export const mapKey = (farmId: string): string => `${MAP}:${farmId}`;

export async function loadOrders(db: AppDB, farmId: string): Promise<{ orders: KlouvesOrders | undefined; map: Record<string, string> }> {
  const server = await serverRecordsOn(db, farmId);
  if (server) await moveLocalOwnerRecords(db, farmId);              // once: what was typed on this phone goes to the server tables, and leaves the local order file
  let o = (await db.settings.get(ordersKey(farmId)))?.value as KlouvesOrders | undefined;
  let m = ((await db.settings.get(mapKey(farmId)))?.value as Record<string, string> | undefined) ?? {};
  if (server) {                                                     // the owner's own orders come from the SERVER rows (synced between phones), added to the Κλούβες import in the same shape
    const customers = await db.customers.where('farm_id').equals(farmId).toArray();
    const unmoved = await unmovedCustomers(db, farmId);              // hata-196: an earlier move already made rows for some of their orders: still counted, under the phone's name
    const crops = await db.crops.where('farm_id').equals(farmId).toArray();
    const orders = (await db.customer_orders.where('farm_id').equals(farmId).toArray()).filter((r) => !r.deleted_at && r.status !== 'cancelled');
    let merged: KlouvesOrders = o ?? { products: [], weeks: {}, skipped: 0, days: {}, clients: [] };
    for (const r of orders) {
      const c: { id?: unknown; name?: unknown; deleted_at?: unknown } | undefined = customers.find((x) => x.id === r.customer_id) ?? unmoved.find((x) => x.id === r.customer_id); const crop = crops.find((x) => x.id === r.crop_id);
      if (!c || c.deleted_at) continue;
      if (!crop) {                                                  // op-3a (B6): the crop row is not on this phone (yet): the order is NOT dropped. It goes in under a product with no crop link, so the board's existing «not counted» note (orders.unmapped / tomorrow.unmapped, «δεν μετριέται» on the load card) names it
        const lost = addCustomerOrder(merged, {}, { customerId: String(c.id), customerName: String(c.name), slug: `?${String(r.crop_id)}`, cropName: String(r.crop_id), day: String(r.for_day), crates: String(r.crates_str) });
        if (lost.ok) merged = lost.orders;                          // lost.map is NOT taken: a link for this product must not exist
        continue;
      }
      const added = addCustomerOrder(merged, m, { customerId: String(c.id), customerName: String(c.name), slug: String(crop.slug), cropName: String(crop.name ?? crop.slug), day: String(r.for_day), crates: String(r.crates_str) });
      if (added.ok) { merged = added.orders; m = added.map; }
    }
    o = merged;
  }
  return { orders: o, map: m };
}
/** The import and its crop matching go together or not at all (hata-143i: a refusal between the two puts left the new orders under the OLD matching). */
export const saveOrders = (db: AppDB, farmId: string, orders: KlouvesOrders, map: Record<string, string>): Promise<void> => db.transaction('rw', db.settings, async () => { await putLocal(db, ordersKey(farmId), orders); await putLocal(db, mapKey(farmId), map); });
const EMPTY_ORDERS: KlouvesOrders = { products: [], weeks: {}, skipped: 0, days: {}, clients: [] };
/** hata-143n: the phone-only add, correct and cancel. The new order file is built from what is STORED now, read inside the same Dexie transaction that writes it (the order file and the crop map together, or neither), never from the
 * screen's copy: a screen that could not read the list back (or an older copy) must not turn 12 saved crates into 3. The result carries what was written, so the screen can show it without another read. */
async function inStoredOrders<R extends { ok: boolean }>(db: AppDB, farmId: string, step: (o: KlouvesOrders, m: Record<string, string>) => R & ({ ok: true; orders: KlouvesOrders; map: Record<string, string> } | { ok: false })): Promise<R> {
  return db.transaction('rw', db.settings, async () => {
    const o = (await db.settings.get(ordersKey(farmId)))?.value as KlouvesOrders | undefined ?? EMPTY_ORDERS;
    const m = ((await db.settings.get(mapKey(farmId)))?.value as Record<string, string> | undefined) ?? {};
    const r = step(o, m);
    if (r.ok) { await putLocal(db, ordersKey(farmId), r.orders); await putLocal(db, mapKey(farmId), r.map); }
    return r;
  });
}
export const addLocalOrder = (db: AppDB, farmId: string, input: CustomerOrderInput): Promise<AddOrderResult> => inStoredOrders(db, farmId, (o, m) => addCustomerOrder(o, m, input));
export type ChangeStoredResult = { ok: true; orders: KlouvesOrders; map: Record<string, string> } | { ok: false; reason: 'crates' | 'missing' };
/** Correct (`crates` given) or cancel (`crates` undefined) one line typed on this phone, on the STORED order file. */
export const changeLocalOrder = (db: AppDB, farmId: string, line: LocalLine, crates: string | undefined): Promise<ChangeStoredResult> => inStoredOrders<ChangeStoredResult>(db, farmId, (o, m) => {
  const r = crates === undefined ? cancelLocalOrder(o, line) : correctLocalOrder(o, line, crates);
  return r.ok ? { ok: true, orders: r.orders, map: m } : r;
});
export async function saveMap(db: AppDB, farmId: string, map: Record<string, string>): Promise<void> { await putLocal(db, mapKey(farmId), map); }

/** An import made before this change sat under one unkeyed key: it belongs to the REAL farm (never to the demo). */
export async function migrateUnkeyedOrders(db: AppDB, realFarmId: string): Promise<void> {
  for (const [old, keyed] of [[ORDERS, ordersKey(realFarmId)], [MAP, mapKey(realFarmId)]] as const) {
    const v = (await db.settings.get(old))?.value;
    if (v === undefined) continue;
    if ((await db.settings.get(keyed)) === undefined) await putLocal(db, keyed, v);
    await delLocal(db, old);
  }
}

const DAY_MS = 86_400_000;
// The Athens day of an instant (the demo only passes noon-UTC anchors, which are the same calendar day in Athens); '' for an unusable one.
const athensDay = (ms: number): string => (Number.isNaN(ms) ? '' : (athensDayOf(new Date(ms).toISOString()) ?? ''));
const monday = (ms: number): string => { const d = new Date(ms); return athensDay(ms - ((d.getUTCDay() + 6) % 7) * DAY_MS); };
/** A small FICTIONAL order list for the demo farm (made-up quantities, no client names): the days around today (summed per week). */
export function demoOrders(todayMs: number): { orders: KlouvesOrders; map: Record<string, string> } {
  const products = [{ id: 'd-sp', name: 'Σπανάκι' }, { id: 'd-ro', name: 'Ρόκα' }, { id: 'd-pa', name: 'Μαϊντανός' }];
  const weeks: Record<string, Record<string, number>> = {};
  // The weeks are cut from the ATHENS day (anchored at noon), never from the UTC day of the instant: between 00:00 and 02:00/03:00 Athens time the UTC day is the day before.
  const today = athensDay(todayMs);
  const base = Date.parse(`${today}T12:00:00Z`); // NaN for an unusable instant: no weeks and no days are made up
  for (let i = -3; i <= 3 && !Number.isNaN(base); i += 1) {
    const ms = base + i * DAY_MS; const d = { 'd-sp': 12, 'd-ro': 6.5, 'd-pa': 4 };
    const w = (weeks[monday(ms)] ??= {});
    for (const [k, q] of Object.entries(d)) { const before = w[k]; if (before === undefined) w[k] = q; else w[k] = before + q; }
  }
  // fictional per-day orders for tomorrow (the Athens day after today), so «Αύριο φεύγουν» can be tried in the demo; made-up clients and quantities
  const days = Number.isNaN(base) ? {} : { [nextDay(today)]: { 'd-c1': { 'd-sp': 8, 'd-ro': 2.5 }, 'd-c2': { 'd-sp': 4, 'd-pa': 4 } } };
  const clients = [{ id: 'd-c1', name: 'Πελάτης Α' }, { id: 'd-c2', name: 'Πελάτης Β' }];
  return { orders: { products, weeks, skipped: 0, days, clients }, map: { 'd-sp': 'spinach', 'd-ro': 'rocket', 'd-pa': 'parsley' } };
}

/** The Κλούβες import (one way, by hand) replaces the imported part of the file only. What belongs to this phone is carried over: the lines typed here (client ids `own:`, summed into the week) and the list of lines cancelled here.
 * Read from the stored file, not from the screen: on the server path the screen also holds the server rows, which must not be written into the file. */
export async function importOrders(db: AppDB, farmId: string, imported: KlouvesOrders, map: Record<string, string>): Promise<KlouvesOrders> {
  const before = (await db.settings.get(ordersKey(farmId)))?.value as KlouvesOrders | undefined;
  const merged = before === undefined ? imported : keepOwnLines(before, imported);
  await saveOrders(db, farmId, merged, map);
  return merged;
}
