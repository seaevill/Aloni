import type { AppDB, Row } from '../db/schema';
import type { KlouvesOrders } from './klouves';
import { mondayOf } from './klouves';
import { addCustomerOrder, clientIdOf, ordersOfCustomer, productIdOf, removeLocalCrates } from './customers';
import { mapKey, ordersKey, saveOrders } from './store';
import { buildCustomerOrder, cancelCustomerOrder } from '../owner-records/records';
import { put, putLocal } from '../repo';

// ar-6a «Αντιγραφή προηγούμενης εβδομάδας»: a DRAFT («πρόχειρο») is a suggestion made from last week's orders. It lives ONLY on this phone (the settings table, never queued, never in a backup) and it is NOT an order:
// «Αύριο φεύγουν», the supply table, the week sums and the income read orders, and none of them reads this key. Only «Επιβεβαίωση» makes a real order, once (the draft is taken out of the store first, in one step).
// No new order status exists on the server: a confirmed draft is an ordinary «open» order.
export interface OrderDraft { id: string; customerId: string; slug: string; day: string; crates: number }
export interface SourceLine { d: string; slug: string; n: number }
export const draftsKey = (farm: string): string => `order_drafts:${farm}`;

const DAY_MS = 86_400_000;
const addDays = (day: string, n: number): string => new Date(Date.parse(`${day}T12:00:00Z`) + n * DAY_MS).toISOString().slice(0, 10);
const sameSlot = (a: { customerId: string; slug: string; day: string }, b: { customerId: string; slug: string; day: string }): boolean => a.customerId === b.customerId && a.slug === b.slug && a.day === b.day;

/** The order lines of one customer as (day, crop slug, crates): the typed and imported ones from the order file, and (on the server path) the server rows that are not cancelled. A product with no crop is left out (it cannot be named). */
export function sourceLines(orders: KlouvesOrders, map: Record<string, string>, customerId: string, server: boolean, rows: readonly Row[], cropRows: readonly Row[]): SourceLine[] {
  const fromFile = ordersOfCustomer(orders, map, customerId).filter((o) => !(server && o.client.startsWith('own:'))).map((o) => ({ d: o.d, slug: o.slug, n: o.n }));
  const fromServer = !server ? [] : rows.filter((r) => r.customer_id === customerId && !r.deleted_at && r.status !== 'cancelled').flatMap((r) => {
    const slug = String(cropRows.find((c) => c.id === r.crop_id)?.slug ?? '');
    return slug === '' ? [] : [{ d: String(r.for_day), slug, n: Number(r.crates_str) }];
  });
  return [...fromServer, ...fromFile];
}

/** Last week's (Monday–Sunday, Athens) lines of one customer moved exactly 7 days on, same crop, whole crates only (a fraction is never guessed). Lines of one crop and day are added up. NOT copied: a day before today, a slot that already has a
 * draft or a real order (so a second tap changes nothing). Pure: the caller gives the ids. */
export function copyLastWeek(source: readonly SourceLine[], customerId: string, today: string, existing: readonly OrderDraft[], live: readonly SourceLine[], newId: () => string): OrderDraft[] {
  const monday = mondayOf(today);
  if (monday === undefined) return [];
  const from = addDays(monday, -7); const to = addDays(monday, -1);
  const sums = new Map<string, SourceLine[]>();
  for (const l of [...source].sort((a, b) => a.d.localeCompare(b.d))) {
    if (l.d < from || l.d > to || !Number.isInteger(l.n) || l.n < 1) continue;
    const key = `${l.d}|${l.slug}`;
    sums.set(key, [...(sums.get(key) ?? []), l]);
  }
  const out: OrderDraft[] = [];
  for (const group of sums.values()) {
    const first = group[0];
    if (first === undefined) continue;
    const s = { d: first.d, slug: first.slug, n: group.map((x) => x.n).reduce((a, b) => a + b) };
    const slot = { customerId, slug: s.slug, day: addDays(s.d, 7) };
    if (slot.day < today || existing.some((e) => sameSlot(e, slot)) || live.some((x) => x.d === slot.day && x.slug === slot.slug)) continue;
    out.push({ id: newId(), ...slot, crates: s.n });
  }
  return out;
}

const valid = (d: unknown): d is OrderDraft => {
  const x = d as Partial<OrderDraft> | null;
  return typeof x === 'object' && x !== null && typeof x.id === 'string' && typeof x.customerId === 'string' && typeof x.slug === 'string' && typeof x.day === 'string' && typeof x.crates === 'number' && Number.isInteger(x.crates) && x.crates >= 1;
}

export async function loadDrafts(db: AppDB, farm: string): Promise<OrderDraft[]> {
  const v = (await db.settings.get(draftsKey(farm)))?.value;
  return Array.isArray(v) ? v.filter(valid) : [];
}
/** Adds drafts in one step; a slot (customer, crop, day) that already has a draft is not added again. */
export const addDrafts = (db: AppDB, farm: string, add: readonly OrderDraft[]): Promise<void> => db.transaction('rw', db.settings, async () => {
  const kept = await loadDrafts(db, farm);
  for (const d of add) if (!kept.some((e) => e.id === d.id || sameSlot(e, d))) kept.push(d);
  await putLocal(db, draftsKey(farm), kept);
});
/** Takes ONE draft out of the store and gives it back; a second caller (a double tap) gets undefined. */
export const claimDraft = (db: AppDB, farm: string, id: string): Promise<OrderDraft | undefined> => db.transaction('rw', db.settings, async () => {
  const all = await loadDrafts(db, farm);
  const found = all.find((d) => d.id === id);
  if (found) await putLocal(db, draftsKey(farm), all.filter((d) => d.id !== id));
  return found;
});

export interface ConfirmCtx { server: boolean; customerName: string; cropName: string; cropRows: readonly Row[]; nowIso: string }
export type Confirmed = { ok: true; draft: OrderDraft } | { ok: false };
class Refused extends Error {}
const EMPTY: KlouvesOrders = { products: [], weeks: {}, skipped: 0, days: {}, clients: [] };

/** «Επιβεβαίωση»: the draft becomes a real order, ONCE. The draft is taken out first, in one step, so a second tap finds nothing. A draft the checks refuse (a day that does not exist, a crop the farm lacks) stays a draft and nothing is written;
 * a write that fails puts the draft back and the error goes on to the screen. Phone-only path: one transaction (draft out, order in). Server path: the order row gets the draft's id (the same id on a retry), status «open» (no new status). */
export async function confirmDraft(db: AppDB, farm: string, id: string, ctx: ConfirmCtx): Promise<Confirmed> {
  if (!ctx.server) {
    try {
      const draft = await db.transaction('rw', db.settings, async () => {
        const d = await claimDraft(db, farm, id);
        if (!d) return undefined;
        const o = ((await db.settings.get(ordersKey(farm)))?.value as KlouvesOrders | undefined) ?? EMPTY;
        const m = ((await db.settings.get(mapKey(farm)))?.value as Record<string, string> | undefined) ?? {};
        const r = addCustomerOrder(o, m, { customerId: d.customerId, customerName: ctx.customerName, slug: d.slug, cropName: ctx.cropName, day: d.day, crates: String(d.crates) });
        if (!r.ok) throw new Refused();                          // aborts the whole step: the draft is still there
        await saveOrders(db, farm, r.orders, r.map);
        return d;
      });
      return draft ? { ok: true, draft } : { ok: false };
    } catch (e) { if (e instanceof Refused) return { ok: false }; throw e; }
  }
  const d = await claimDraft(db, farm, id);
  if (!d) return { ok: false };
  const crop = ctx.cropRows.find((c) => c.slug === d.slug && !c.deleted_at);
  const built = crop ? buildCustomerOrder({ customerId: d.customerId, cropId: String(crop.id), crates: String(d.crates), day: d.day }, farm, ctx.nowIso, d.id) : undefined;
  if (!built?.ok) { await addDrafts(db, farm, [d]); return { ok: false }; }
  try { await put(db, 'customer_orders', built.row, 'insert'); } catch (e) { await addDrafts(db, farm, [d]); throw e; }
  return { ok: true, draft: d };
}

/** «Αναίρεση» within 5 s: the order made by `confirmDraft` is taken out again (phone-only path: its crates come off the sums, with no trace in the cancelled list; server path: the same row is set to the existing «cancelled» status) and the draft comes
 * back under a NEW id. Only an undo that really took the order out brings the draft back, so a second undo changes nothing. */
export async function undoConfirm(db: AppDB, farm: string, done: { draft: OrderDraft }, ctx: ConfirmCtx): Promise<boolean> {
  const d = done.draft;
  const back: OrderDraft = { ...d, id: crypto.randomUUID() };
  if (!ctx.server) return db.transaction('rw', db.settings, async () => {
    const o = (await db.settings.get(ordersKey(farm)))?.value as KlouvesOrders | undefined;
    const r = o && removeLocalCrates(o, { d: d.day, client: clientIdOf(d.customerId), product: productIdOf(d.slug) }, d.crates);
    if (!r?.ok) return false;
    const m = ((await db.settings.get(mapKey(farm)))?.value as Record<string, string> | undefined) ?? {};
    await saveOrders(db, farm, r.orders, m);
    await addDrafts(db, farm, [back]);
    return true;
  });
  const row = await db.customer_orders.get(d.id);
  const b = row && cancelCustomerOrder(row, ctx.nowIso);
  if (!b?.ok) return false;
  await put(db, 'customer_orders', b.row, 'update');
  await addDrafts(db, farm, [back]);
  return true;
}
