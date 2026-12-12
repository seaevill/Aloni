import type { KlouvesOrders } from './klouves';
import { isLostProductId } from './customers';

// «Αποστολή»: what goes out on one day, per client (from the Κλούβες backup, read by hand). Display and a text to copy for the driver.
// It carries NO spray, waiting-period or label information: held crops are shown on screen only.

const FRACTION = ['', '¼', '½', '¾'] as const;

/** Crates in quarters as the farmer writes them: 4.5 → «4½», 0.25 → «¼», 6 → «6». A value that is not a multiple of ¼ (it is skipped at import) prints as its plain number. Quarters are exact in binary, so nothing is rounded. */
export function fractionText(q: number): string {
  if (!Number.isFinite(q) || q < 0) return '';
  const quarters = q * 4;
  if (!Number.isInteger(quarters)) return String(q);
  const rest = quarters % 4;
  const whole = (quarters - rest) / 4;
  if (rest === 0) return String(whole);
  return whole === 0 ? FRACTION[rest] : `${whole}${FRACTION[rest]}`;
}

export interface DispatchItem { productId: string; name: string; qty: number; slug: string | undefined; /** op-3e: the crop row of this server order is missing: `name` is a raw id, the screen says «άγνωστο είδος» */ lost?: true }
/** `source`: a client id `own:…` was typed on this phone (or is its server row); any other id came from the Κλούβες import. `twin` (hata-86): the same customer has a line for the same crop on this day from BOTH sources, so the order may be counted twice.
 * The app cannot know which one is right: nothing is merged or dropped, the card only says so. */
export interface DispatchClient { clientId: string; name: string; items: DispatchItem[]; total: number; source?: 'phone' | 'klouves'; twin?: boolean }

/** hata-82: a line typed here (`own-crop:<slug>`) and a line of the Κλούβες import or the Demo (`d-sp`) are the same crop through the map, so for one client and day they read as ONE row (crates added, the first product's name kept). A product with no crop stays its own row. */
function oneRowPerCrop(list: DispatchItem[]): DispatchItem[] {
  const out: DispatchItem[] = [];
  for (const item of list) {
    const same = item.slug === undefined ? undefined : out.find((o) => o.slug === item.slug);
    if (same === undefined) out.push({ ...item }); else same.qty = [same.qty, item.qty].reduce((a, b) => a + b);
  }
  return out;
}

/** The clients of one day, A–Z, each with their products; a client or product without a name in the backup is shown by its id (never dropped). */
export function dispatchDay(orders: KlouvesOrders | undefined, map: Readonly<Record<string, string>>, date: string): DispatchClient[] {
  const day = orders?.days?.[date];
  if (!orders || !day) return [];
  const cname = (id: string): string => orders.clients?.find((c) => c.id === id)?.name ?? id;
  const pname = (id: string): string => orders.products.find((p) => p.id === id)?.name ?? id;
  const out: DispatchClient[] = [];
  for (const [clientId, items] of Object.entries(day)) {
    const list = oneRowPerCrop(Object.entries(items).filter(([, q]) => q > 0).map(([productId, qty]) => ({ productId, name: pname(productId), qty, slug: map[productId] })));
    for (const item of list) if (isLostProductId(item.productId)) item.lost = true;
    if (list.length === 0) continue;
    out.push({ clientId, name: cname(clientId), items: list, total: list.reduce((a, i) => a + i.qty, 0), source: clientId.startsWith('own:') ? 'phone' : 'klouves', twin: false });
  }
  for (const c of out) {
    const other = out.find((o) => o.clientId === (c.clientId.startsWith('own:') ? c.clientId.slice(4) : `own:${c.clientId}`));
    c.twin = other !== undefined && c.items.some((i) => i.slug !== undefined && other.items.some((x) => x.slug === i.slug));
  }
  return out.sort((a, b) => a.name.localeCompare(b.name, 'el'));
}

export interface DispatchLabels { header: string; total: (qty: string, n: number) => string; /** what a line with a missing crop row is called (op-3e); without it the line keeps its stored name */ unknownName?: string }
/** The text for the driver: one line per client, then the total. */
export function dispatchText(clients: readonly DispatchClient[], labels: DispatchLabels): string {
  const lines = clients.map((c) => `${c.name}: ${c.items.map((i) => `${i.lost === true && labels.unknownName !== undefined ? labels.unknownName : i.name} ${fractionText(i.qty)}`).join(' · ')}`);
  const all = clients.reduce((a, c) => a + c.total, 0);
  return [labels.header, ...lines, labels.total(fractionText(all), all)].join('\n');
}

/** Share sheet first, then the clipboard, then «select it yourself». */
export async function copyText(text: string, nav: { share?: (d: { text: string }) => Promise<void>; clipboard?: { writeText: (s: string) => Promise<void> } }): Promise<'shared' | 'copied' | 'manual' | 'cancelled'> {
  try { if (nav.share) { await nav.share({ text }); return 'shared'; } } catch (e) { if (e instanceof Error && e.name === 'AbortError') return 'cancelled'; /* refused: try the next way */ }
  try { if (nav.clipboard) { await nav.clipboard.writeText(text); return 'copied'; } } catch { /* fall through */ }
  return 'manual';
}
