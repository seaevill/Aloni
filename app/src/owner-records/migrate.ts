import type { AppDB } from '../db/schema';
import { put, putLocal } from '../repo';
import { buildCustomer, buildCustomerOrder, buildWorkerCard } from './records';
import { mondayOf, type KlouvesOrders } from '../orders/klouves';
import { mapKey, ordersKey } from '../orders/store';
import { clientIdOf } from '../orders/customers';
import { READ_CAP_MS } from '../ui/useRead';

// The one-time move of what the owner typed on THIS phone (customers, own orders, worker cards) into the server tables, once 0037 is confirmed. Idempotent: a marker per farm, and every row keeps the id it had.
// The own entries are taken out of the local order file afterwards (the screens read the server rows), so nothing is counted twice. The Κλούβες import part of that file is left untouched.
const MARK = (farm: string): string => `owner_records_moved:${farm}`;
interface LocalCustomer { id: string; name: string; phone: string; note: string }

/** hata-196: the phone's customers the server row cannot hold (e.g. a note over 2000 characters), so the move never wrote them. They stay as typed in this phone's list, and so do their orders; the screens read them from there.
 * A customer that has a server row (also a removed one) is not one of these. */
function unmovedOf(local: unknown, rows: readonly { id?: unknown }[], farm: string): LocalCustomer[] {
  const onServer = new Set(rows.map((c) => String(c.id)));
  return ((local as LocalCustomer[] | undefined) ?? []).filter((c) => !onServer.has(c.id) && !buildCustomer(c, farm, '', c.id).ok);
}
export async function unmovedCustomers(db: AppDB, farm: string): Promise<LocalCustomer[]> {
  return unmovedOf((await db.settings.get(`customers:${farm}`))?.value, await db.customers.where('farm_id').equals(farm).toArray(), farm);
}

// hata-151: Customers, Today, Orders, the loads board and the worker card all call this on open. Several runs at once each read «not moved yet» and wrote the same rows (customers: ConstraintError, a rejected read; orders and cards: a second copy under a new id).
// Now callers share ONE run per farm, and the whole move is ONE transaction that re-reads the marker inside, so a second tab (no shared run) cannot repeat it either. It moves everything or nothing.
// A caller joins a run only while it is younger than the read cap: a run that hangs (the phone's database held by another tab) must never trap the retry behind it; the retry starts a fresh run, and the marker re-read inside the transaction keeps that safe.
// If the shared run rejects, every caller that joined it rejects too (nothing is swallowed). After a rollback `refreshPending` may have left the pending-count signals stale until the next write or sync tick.
const running = new Map<string, { run: Promise<boolean>; at: number }>();
export function moveLocalOwnerRecords(db: AppDB, farm: string, now = new Date().toISOString()): Promise<boolean> {
  const key = `${db.name}:${farm}`;
  const shared = running.get(key);
  if (shared && Date.now() - shared.at < READ_CAP_MS) return shared.run.then(() => false);   // the run that was already going did the move; this caller only waits for it
  const run: Promise<boolean> = db.transaction('rw', [db.settings, db.customers, db.customer_orders, db.worker_cards, db.crops, db.workers, db.outbox], () => move(db, farm, now)).finally(() => { if (running.get(key)?.run === run) running.delete(key); });
  running.set(key, { run, at: Date.now() });
  return run;
}
async function move(db: AppDB, farm: string, now: string): Promise<boolean> {
  const first = (await db.settings.get(MARK(farm))) === undefined;
  if (first) {
    const customers = ((await db.settings.get(`customers:${farm}`))?.value as LocalCustomer[] | undefined) ?? [];
    for (const c of customers) { const r = buildCustomer({ name: c.name, phone: c.phone, note: c.note }, farm, now, c.id); if (r.ok) { await put(db, 'customers', r.row, 'insert');  } }
  }
  await moveOwnLines(db, farm, now);        // op-3a (B7): every run, not only the first: a line that could not be written stays in the file and follows as soon as it can
  if (!first) return false;
  const workers = await db.workers.where('farm_id').equals(farm).toArray();
  for (const w of workers) {
    const card = (await db.settings.get(`worker_card:${farm}:${String(w.id)}`))?.value as { surname?: string; phone?: string } | undefined;
    if (!card || ((card.surname ?? '') === '' && (card.phone ?? '') === '')) continue;
    const r = buildWorkerCard({ workerId: String(w.id), surname: card.surname, phone: card.phone }, farm, now, crypto.randomUUID());
    if (r.ok) { await put(db, 'worker_cards', r.row, 'insert');  }
  }
  await putLocal(db, MARK(farm), now);
  return true;
}

/** op-3a (B7): an own order line leaves the local file ONLY in the same transaction that writes its server row, so a line is never in neither place and never in both. A line that cannot be written yet (the crop row is not on this phone, or the row builder refuses it)
 * stays in the file and is tried again on the next run; the transaction is the only guard against a second copy, so a retry never makes one. The Κλούβες import part of the file is left untouched. */
async function moveOwnLines(db: AppDB, farm: string, now: string): Promise<void> {
  const orders = (await db.settings.get(ordersKey(farm)))?.value as KlouvesOrders | undefined;
  if (!orders?.days) return;
  const map = ((await db.settings.get(mapKey(farm)))?.value as Record<string, string> | undefined) ?? {};
  const crops = await db.crops.where('farm_id').equals(farm).toArray();
  const hasOwn = Object.values(orders.days).some((d) => Object.keys(d).some((c) => c.startsWith('own:'))) || (orders.clients ?? []).some((c) => c.id.startsWith('own:')) || orders.products.some((p) => p.id.startsWith('own-crop:'));
  if (!hasOwn) return;                      // nothing of this phone's own in the file: the Κλούβες import (its weekly totals too) is not touched
  // hata-196: a server row for an unmoved customer's order would name a customer the server does not have. Read directly here: a helper's extra `await` level ends this Dexie transaction too early.
  const phoneList = (await db.settings.get(`customers:${farm}`))?.value;
  const stays = new Set(unmovedOf(phoneList, await db.customers.where('farm_id').equals(farm).toArray(), farm).map((c) => clientIdOf(c.id)));
  const days: NonNullable<KlouvesOrders['days']> = {};
  for (const [day, byClient] of Object.entries(orders.days)) {
    const byClientKept: Record<string, Record<string, number>> = {};
    for (const [client, items] of Object.entries(byClient)) {
      if (!client.startsWith('own:') || stays.has(client)) { byClientKept[client] = items; continue; }
      const left: Record<string, number> = {};
      for (const [product, qty] of Object.entries(items)) {
        const slug = map[product] ?? '';
        const crop = crops.find((c) => c.slug === slug);
        const r = crop ? buildCustomerOrder({ customerId: client.slice(4), cropId: String(crop.id), crates: String(qty), day }, farm, now, crypto.randomUUID()) : undefined;
        if (r?.ok) await put(db, 'customer_orders', r.row, 'insert'); else left[product] = qty;
      }
      if (Object.keys(left).length > 0) byClientKept[client] = left;
    }
    if (Object.keys(byClientKept).length > 0) days[day] = byClientKept;
  }
  const clientsUsed = new Set(Object.values(days).flatMap((d) => Object.keys(d)));
  const productsUsed = new Set(Object.values(days).flatMap((d) => Object.values(d).flatMap((i) => Object.keys(i))));
  const weeks = weeksOf(days);            // the week totals are rebuilt from what is left (moved own entries gone)
  const next = { ...orders, days, weeks, clients: (orders.clients ?? []).filter((c) => !c.id.startsWith('own:') || clientsUsed.has(c.id)), products: orders.products.filter((p) => !p.id.startsWith('own-crop:') || productsUsed.has(p.id)) };
  if (JSON.stringify(next) !== JSON.stringify(orders)) await putLocal(db, ordersKey(farm), next);          // a run that moved nothing and changed nothing writes nothing
}
function weeksOf(days: NonNullable<KlouvesOrders['days']>): KlouvesOrders['weeks'] {
  const weeks: Record<string, Record<string, number>> = {};
  for (const [day, byClient] of Object.entries(days)) {
    const monday = mondayOf(day);
    if (monday === undefined) continue;
    const week: Record<string, number> = weeks[monday] ?? {};
    for (const items of Object.values(byClient)) for (const [p, q] of Object.entries(items)) { const before = week[p]; if (before === undefined) week[p] = q; else week[p] = before + q; }
    weeks[monday] = week;
  }
  return weeks;
}
