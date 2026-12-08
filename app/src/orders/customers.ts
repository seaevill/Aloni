import { parseWhole } from '@aloni/rules-core';
import type { KlouvesOrders } from './klouves';
import { mondayOf } from './klouves';

// Orders the owner types himself («Νέα παραγγελία»: customer × crop × crates × day). They go into the SAME shape as the Κλούβες import (client, product, day line, week total) with ids that cannot clash with an import (`own:` / `own-crop:`),
// so «Αύριο φεύγουν» and the supply table read them without a second code path. Whole crates only; an unreadable number or a day that does not exist is refused, never guessed. Stored on this phone, per farm (the server table comes with 0037).
export interface CustomerOrderInput { customerId: string; customerName: string; slug: string; cropName: string; day: string; crates: string }
export type AddOrderResult = { ok: true; orders: KlouvesOrders; map: Record<string, string> } | { ok: false; reason: 'crates' | 'day' };

// A customer id that already carries the prefix (the season Demo's `own:season-A`) is the client id as it is: prefixing twice made a second, empty client (hata-54).
export const clientIdOf = (customerId: string): string => (customerId.startsWith('own:') ? customerId : `own:${customerId}`);
/** Every client id that is this customer: the typed one (`own:<id>`) and the plain id of the Κλούβες import. The week sum and the page's order list both read exactly these. */
export const clientIdsOf = (customerId: string): string[] => [...new Set([clientIdOf(customerId), customerId])];
export interface CustomerOrderLine { d: string; slug: string; n: number; client: string; product: string }
/** The order lines of one customer, newest day first; a product with no crop mapped is left out (it cannot be named). */
export function ordersOfCustomer(orders: KlouvesOrders, map: Record<string, string>, customerId: string): CustomerOrderLine[] {
  const ids = clientIdsOf(customerId);
  return Object.entries(orders.days ?? {}).flatMap(([d, byClient]) => ids.flatMap((id) => Object.entries(byClient[id] ?? {}).map(([product, n]) => ({ d, slug: map[product] ?? '', n, client: id, product })))).filter((x) => x.slug !== '').sort((a, b) => b.d.localeCompare(a.d));
}
export const productIdOf = (slug: string): string => `own-crop:${slug}`;

function bump(rec: Record<string, number>, key: string, add: number): void {
  const before = rec[key];
  if (before === undefined) rec[key] = add; else rec[key] = before + add;
}

export function addCustomerOrder(orders: KlouvesOrders, map: Record<string, string>, input: CustomerOrderInput): AddOrderResult {
  const n = parseWhole<'Crates'>(input.crates.trim());
  if (!n.known || n.value <= 0) return { ok: false, reason: 'crates' };
  const monday = mondayOf(input.day);
  if (monday === undefined) return { ok: false, reason: 'day' };
  const client = clientIdOf(input.customerId); const product = productIdOf(input.slug);
  const clients = (orders.clients ?? []).some((c) => c.id === client) ? [...(orders.clients ?? [])] : [...(orders.clients ?? []), { id: client, name: input.customerName }];
  const products = orders.products.some((p) => p.id === product) ? [...orders.products] : [...orders.products, { id: product, name: input.cropName }];
  const days = { ...(orders.days ?? {}) };
  const day = { ...(days[input.day] ?? {}) };
  const line: Record<string, number> = { ...(day[client] ?? {}) };
  bump(line, product, n.value);
  day[client] = line; days[input.day] = day;
  const weeks: Record<string, Record<string, number>> = { ...orders.weeks };
  const prev = weeks[monday];
  const week: Record<string, number> = {};
  if (prev !== undefined) Object.assign(week, prev);
  weeks[monday] = week;
  bump(week, product, n.value);
  return { ok: true, orders: { ...orders, products, clients, days, weeks }, map: { ...map, [product]: input.slug } };
}

export type CustomerWeek = { kind: 'crates'; n: number } | { kind: 'none' } | { kind: 'unknown' };

/** This week's crates for one customer of the list. Orders typed here sit under `own:<id>`; the Κλούβες import (and the Demo season) keep the plain id: both are this customer. A customer with no client entry under either id, while the
 * order data holds clients nobody has claimed, is «unknown» (not matched yet), never «—». «—» (`none`) is only for a linked customer with nothing this week, or when there is nothing to match against. */
export function customerWeek(orders: KlouvesOrders | undefined, week: ReadonlyMap<string, number>, customerId: string, ownIds: readonly string[]): CustomerWeek {
  const ids = clientIdsOf(customerId);
  const clients = orders?.clients ?? [];
  if (!clients.some((c) => ids.includes(c.id))) {
    const claimed = new Set(ownIds.flatMap(clientIdsOf));
    return clients.some((c) => !claimed.has(c.id)) ? { kind: 'unknown' } : { kind: 'none' };
  }
  const sums: Record<string, number> = {};
  for (const id of ids) { const n = week.get(id); if (n !== undefined) bump(sums, 'n', n); }
  const n = sums.n;
  return n !== undefined && n > 0 ? { kind: 'crates', n } : { kind: 'none' };
}

/** Crates ordered per client in the Monday–Sunday week of `day` (quarters kept exactly). A client with nothing that week is absent from the map: the screen says «—», never 0. */
export function weekCratesByClient(orders: KlouvesOrders | undefined, day: string): Map<string, number> {
  const sums: Record<string, number> = {};
  const monday = mondayOf(day);
  if (orders?.days === undefined || monday === undefined) return new Map();
  const start = Date.parse(`${monday}T12:00:00Z`);
  for (const [d, byClient] of Object.entries(orders.days)) {
    const ms = Date.parse(`${d}T12:00:00Z`);
    if (!(ms >= start && ms < start + 7 * 86_400_000)) continue;
    for (const [client, items] of Object.entries(byClient)) for (const q of Object.values(items)) bump(sums, client, q);
  }
  return new Map(Object.entries(sums));
}

// hata-76: correct or cancel a line typed on this phone (the phone-only path). A line is the sum of one day × client × product, so a correction SETS that sum (100 → 3 is 3, never 103) and moves the week sum by the difference.
// A cancel takes the line out of the sums (the board, the dispatch and the week no longer count it) and keeps it in `cancelled`, so nothing is lost. Only a line that is there can be changed; the input is never mutated.
export interface LocalLine { d: string; client: string; product: string }
export type ChangeOrderResult = { ok: true; orders: KlouvesOrders } | { ok: false; reason: 'crates' | 'missing' };
function change(orders: KlouvesOrders, line: LocalLine, next: number | undefined, record = true): ChangeOrderResult {
  const before = orders.days?.[line.d]?.[line.client]?.[line.product];
  const monday = mondayOf(line.d);
  if (before === undefined || monday === undefined) return { ok: false, reason: 'missing' };
  const days = { ...(orders.days ?? {}) };
  const byClient = { ...(days[line.d] ?? {}) };
  const items = { ...(byClient[line.client] ?? {}) };
  if (next === undefined) delete items[line.product]; else items[line.product] = next;
  if (Object.keys(items).length === 0) delete byClient[line.client]; else byClient[line.client] = items;
  if (Object.keys(byClient).length === 0) delete days[line.d]; else days[line.d] = byClient;
  const week = { ...(orders.weeks[monday] ?? {}) };
  const sum = week[line.product];
  if (sum !== undefined) week[line.product] = [sum, -before, ...(next === undefined ? [] : [next])].reduce((a, b) => a + b);
  const kept = orders.cancelled ?? [];
  const cancelled = next === undefined && record ? [...kept, { d: line.d, client: line.client, product: line.product, n: before }] : orders.cancelled;
  const out: KlouvesOrders = { ...orders, days, weeks: { ...orders.weeks, [monday]: week } };
  if (cancelled !== undefined) out.cancelled = cancelled;
  return { ok: true, orders: out };
}
export function correctLocalOrder(orders: KlouvesOrders, line: LocalLine, crates: string): ChangeOrderResult {
  const n = parseWhole<'Crates'>(crates.trim());
  if (!n.known || n.value <= 0) return { ok: false, reason: 'crates' };
  return change(orders, line, n.value);
}
/** ar-6a: takes `n` crates off a line again (the undo of a confirmed draft). Not a cancel: nothing is added to the `cancelled` list, the line goes back to what it was. */
export function removeLocalCrates(orders: KlouvesOrders, line: LocalLine, n: number): ChangeOrderResult {
  const before = orders.days?.[line.d]?.[line.client]?.[line.product];
  if (before === undefined || before < n) return { ok: false, reason: 'missing' };
  return change(orders, line, before === n ? undefined : before - n, false);
}
export const cancelLocalOrder = (orders: KlouvesOrders, line: LocalLine): ChangeOrderResult => change(orders, line, undefined);

/** hata-80: a new Κλούβες import carries over what is this phone's own: the lines typed here (client id `own:…`, with their client and product names, added to the week sums again) and the `cancelled` list. A line of the import is never touched; an import never has the `own:` prefix, so nothing is matched wrongly. */
export function keepOwnLines(before: KlouvesOrders, imported: KlouvesOrders): KlouvesOrders {
  const days = { ...imported.days }; const weeks = { ...imported.weeks }; const products = [...imported.products]; const clients = [...(imported.clients ?? [])];
  const keep = <T extends { id: string }>(into: T[], from: T[] | undefined, id: string): void => { const x = from?.find((p) => p.id === id); if (x !== undefined && !into.some((p) => p.id === id)) into.push(x); };
  for (const [d, byClient] of Object.entries(before.days ?? {})) for (const [client, items] of Object.entries(byClient)) {
    const monday = mondayOf(d);
    if (!client.startsWith('own:') || monday === undefined) continue;
    days[d] = { ...days[d], [client]: { ...items } };
    const week = (weeks[monday] = { ...weeks[monday] });
    for (const [p, n] of Object.entries(items)) { bump(week, p, n); keep(products, before.products, p); }
    keep(clients, before.clients, client);
  }
  const out: KlouvesOrders = { ...imported, products, clients, days, weeks };
  if (before.cancelled !== undefined) out.cancelled = before.cancelled;
  return out;
}
