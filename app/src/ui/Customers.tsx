import { logRefused, useSubmit } from './useSubmit';
import { SaveFailed } from './SaveFailed';
import type { ComponentChildren } from 'preact';
import { useRef, useState } from 'preact/hooks';
import { activeFarm, dataVersion, db } from '../db';
import { t } from '../i18n';
import { formatCrates } from '../i18n/format';
import { addLocalOrder, changeLocalOrder, loadOrders } from '../orders/store';
import { clientIdsOf, customerWeek, ordersOfCustomer, weekCratesByClient } from '../orders/customers';
import { nextDay } from '../orders/tomorrow';
import { athensToday } from '../plantings/planting';
import { CATALOG } from '../crops/catalog';
import { put, putLocal } from '../repo';
import { serverRecordsOn } from '../owner-records/mode';
import { buildCustomer, buildCustomerOrder, cancelCustomerOrder, correctCustomerOrder } from '../owner-records/records';
import { useRows } from './useRows';
import { useRead } from './useRead';
import { ErrorState } from './states';
import type { KlouvesOrders } from '../orders/klouves';
import { BackBar } from './BackBar';
import { Card, ListRow, SheetActions } from './ds';
import { OrderLines, type OrderLine } from './CustomerOrderLines';

// Παραγγελίες → Πελάτες: the owner's customers (name, phone, note) and the orders he types for them. Everything stays on this phone, per farm; only the owner opens this screen. The orders go into the same shape the Κλούβες import
// uses, so «Αύριο φεύγουν» and the supply table read them.
export interface Customer { id: string; name: string; phone: string; note: string }
const key = (farm: string): string => `customers:${farm}`;
const EMPTY: KlouvesOrders = { products: [], weeks: {}, skipped: 0, days: {}, clients: [] };

export async function loadCustomers(farm: string, server: boolean): Promise<Customer[]> {
  if (server) return (await db.customers.where('farm_id').equals(farm).toArray()).filter((c) => !c.deleted_at).map((c) => ({ id: String(c.id), name: String(c.name), phone: String(c.phone ?? ''), note: String(c.note ?? '') }));
  return ((await db.settings.get(key(farm)))?.value as Customer[] | undefined) ?? [];
}

/** `head`: the switch row of the Παραγγελίες tab (rk-2b), drawn under the back bar so the list reads as the second view of the tab. */
export function Customers({ onBack, onOrders, head, startOrdering = false }: { onBack: () => void; onOrders?: () => void; head?: ComponentChildren; startOrdering?: boolean }) {
  const farm = activeFarm.value;
  const [list, setList] = useState<Customer[] | undefined>(undefined);
  const [orders, setOrders] = useState<KlouvesOrders>(EMPTY);
  const [map, setMap] = useState<Record<string, string>>({});
  const [adding, setAdding] = useState(false);
  const [server, setServer] = useState(false);
  const crops = useRows('crops');
  const orderRows = useRows('customer_orders');
  const [open, setOpen] = useState<string | undefined>(undefined);
  const [ordering, setOrdering] = useState(startOrdering);   // rk-2b: «Νέα παραγγελία» from the list: pick the customer and fill the form on ONE screen
  const reload = async () => { const on = await serverRecordsOn(db, farm); setServer(on); const o = await loadOrders(db, farm); setOrders(o.orders ?? EMPTY); setMap(o.map); setList(await loadCustomers(farm, on)); };      // loadOrders first: it moves the local records to the server tables once, when the owner confirmed 0037
  const read = useRead(reload, [farm]);   // hata-149 part 2: an unread list is not «no customers»: «add» would write the one new customer over the stored list, so it waits for the read
  const week = weekCratesByClient(orders, athensToday(new Date()) ?? '');
  const weekLine = (client: string): string => { const n = week.get(client); return n === undefined ? '' : t('ui.cust.week', { n: formatCrates(n) }); };
  const ownIds = (list ?? []).map((c) => c.id);
  const ownWeek = (id: string): string => { const w = customerWeek(orders, week, id, ownIds); return w.kind === 'crates' ? t('ui.cust.week', { n: formatCrates(w.n) }) : w.kind === 'none' ? '' : t('value.unknown'); };   // unmatched = «άγνωστο», never «—»
  const unmatched = ownIds.filter((id) => customerWeek(orders, week, id, ownIds).kind === 'unknown').length;
  const imported = (orders.clients ?? []).filter((c) => !c.id.startsWith('own:') && !ownIds.includes(c.id));      // a client the list already owns is shown once, under its own row
  const shown = (list ?? []).find((c) => c.id === open);
  const afterSave = async (o?: KlouvesOrders, m?: Record<string, string>) => { if (!server && o) { setOrders(o); setMap(m ?? map); } dataVersion.value++; try { await reload(); return true; } catch (e) { logRefused(e); return false; } };   // hata-143n: the WRITE is already done; what was written is shown at once, and a refused read-back after it is logged and said, never reported as «not saved»
  if (shown) return <CustomerPage customer={shown} orders={orders} map={map} onBack={() => setOpen(undefined)} server={server} cropRows={crops.rows ?? []} orderRows={orderRows.rows ?? []} farm={farm} onSaved={afterSave} />;
  if (ordering) return <NewOrder list={list ?? []} onBack={() => setOrdering(false)} page={{ orders, map, server, cropRows: crops.rows ?? [], orderRows: orderRows.rows ?? [], farm, onSaved: afterSave }} />;
  if (adding) return <NewCustomer onBack={() => setAdding(false)} onSave={async (c) => { if (server) { const r = buildCustomer({ name: c.name, phone: c.phone, note: c.note }, farm, new Date().toISOString(), c.id); if (r.ok) await put(db, 'customers', r.row, 'insert'); dataVersion.value++; } else await putLocal(db, key(farm), [...(list ?? []), c]); await reload(); setAdding(false); }} />;
  return (
    <section data-testid="customers">
      <BackBar onBack={onBack} testId="customers-back" />
      <h1 tabIndex={-1}>{t('ui.cust.title')}</h1>
      {head}
      {read.failed ? <div data-testid="customers-unread"><ErrorState onRetry={read.retry} /></div> : read.loaded && <>
      <button class="btn" data-testid="order-new" disabled={(list ?? []).length === 0} onClick={() => setOrdering(true)}>{t('ui.cust.neworder')}</button>
      {list !== undefined && list.length === 0 && imported.length === 0 && <p class="muted" data-testid="customers-none">{t('ui.cust.none')}</p>}
      {(list ?? []).map((c) => <ListRow key={c.id} testid="customer" heading={c.name} meta={[c.phone === '' ? t('ui.cust.phone.none') : c.phone, ownWeek(c.id)].filter((x) => x !== '').join(' · ')} onClick={() => setOpen(c.id)} />)}
      {unmatched > 0 && onOrders && <button class="btn secondary" data-testid="customers-match" onClick={onOrders}>{t('orders.map.toggle', { n: unmatched })}</button>}
      {imported.map((c) => <ListRow key={c.id} testid="customer-imported" heading={c.name} meta={[t('ui.cust.imported'), weekLine(c.id)].filter((x) => x !== '').join(' · ')} />)}
      <button class="btn" data-testid="customer-add" onClick={() => setAdding(true)}>{t('ui.cust.add')}</button>
      </>}
      {!server && <p class="muted">{t('ui.cust.local')}</p>}
    </section>
  );
}

/** hata-76: what the client page lists. On the server path an own order is its server row (with its status; a cancelled one stays in the list); the Κλούβες import lines come from the order file. On the phone-only path an own line is a sum of the
 * order file (`local` says which) and the lines cancelled there are read from its `cancelled` list (hata-80: also on the server path, read-only history of what was cancelled on this phone before the move). Imported lines are shown but cannot be changed here. */
export function orderLines(customerId: string, orders: KlouvesOrders, map: Record<string, string>, server: boolean, rows: readonly import('../db/schema').Row[], cropRows: readonly import('../db/schema').Row[], cropName: (slug: string) => string): OrderLine[] {
  const ids = clientIdsOf(customerId);
  const fromFile: OrderLine[] = ordersOfCustomer(orders, map, customerId).filter((o) => !(server && o.client.startsWith('own:'))).map((o) => ({ key: `${o.d}|${o.client}|${o.product}`, d: o.d, crop: cropName(o.slug), n: o.n, status: 'open' as const, own: o.client.startsWith('own:'), local: { d: o.d, client: o.client, product: o.product } }));
  const gone: OrderLine[] = (orders.cancelled ?? []).filter((c) => ids.includes(c.client) && (map[c.product] ?? '') !== '').map((c, i) => ({ key: `x${i}|${c.d}|${c.product}`, d: c.d, crop: cropName(map[c.product] ?? ''), n: c.n, status: 'cancelled' as const, own: false }));
  const fromServer: OrderLine[] = !server ? [] : rows.filter((r) => r.customer_id === customerId && !r.deleted_at).map((r) => ({ key: String(r.id), d: String(r.for_day), crop: cropName(String(cropRows.find((c) => c.id === r.crop_id)?.slug ?? '')), n: Number(r.crates_str), status: r.status === 'cancelled' ? 'cancelled' as const : r.status === 'sent' ? 'sent' as const : 'open' as const, own: true }));
  return [...fromServer, ...fromFile, ...gone].sort((a, b) => b.d.localeCompare(a.d));
}

/** dt-5 (78): the number as typed is shown; the link keeps only digits and a leading «+». */
export const telHref = (phone: string): string => 'tel:' + phone.replace(/(?!^\+)[^\d]/g, '');

function NewCustomer({ onBack, onSave }: { onBack: () => void; onSave: (c: Customer) => Promise<void> }) {
  const [name, setName] = useState(''); const [phone, setPhone] = useState(''); const [note, setNote] = useState(''); const [bad, setBad] = useState(false);
  const { busy, failed, submit: guard } = useSubmit(true);   // hata-143d: a refused save keeps the typed name, phone and note, and says so
  const submit = async () => { if (name.trim() === '') { setBad(true); return; } await onSave({ id: crypto.randomUUID(), name: name.trim(), phone: phone.trim(), note: note.trim() }); };
  return (
    <section data-testid="customer-new">
      <BackBar onBack={onBack} testId="customer-new-back" />
      <h1 tabIndex={-1}>{t('ui.cust.add')}</h1>
      <label class="field">{t('ui.cust.name')}<input class="input" data-kind="name" value={name} autoComplete="off" data-testid="customer-name" onInput={(e) => setName((e.target as HTMLInputElement).value)} /></label>
      {bad && <p class="msg error" role="alert" data-testid="customer-name-error">{t('ui.cust.err.name')}</p>}
      <label class="field">{t('ui.cust.phone')}<input class="input" type="tel" value={phone} autoComplete="off" data-testid="customer-phone" onInput={(e) => setPhone((e.target as HTMLInputElement).value)} /></label>
      <label class="field">{t('ui.cust.note')}<input class="input" value={note} autoComplete="off" data-testid="customer-note" onInput={(e) => setNote((e.target as HTMLInputElement).value)} /></label>
      <SaveFailed failed={failed} />
      <SheetActions><button class="btn" data-testid="customer-save" disabled={busy} onClick={() => void guard(submit)}>{t('ui.cust.save')}</button></SheetActions>
    </section>
  );
}

function CustomerPage({ customer, orders, map, onBack, onSaved, server, cropRows, orderRows, farm, compact = false }: { compact?: boolean; customer: Customer; orders: KlouvesOrders; map: Record<string, string>; onBack?: () => void; onSaved: (o?: KlouvesOrders, m?: Record<string, string>) => Promise<boolean>; server: boolean; cropRows: readonly import('../db/schema').Row[]; orderRows: readonly import('../db/schema').Row[]; farm: string }) {
  const today = athensToday(new Date()) ?? '';
  const [slug, setSlug] = useState(''); const [crates, setCrates] = useState(''); const [day, setDay] = useState(nextDay(today));
  const [err, setErr] = useState<'crates' | 'day' | 'crop' | undefined>(undefined); const [saved, setSaved] = useState(false);
  const cropName = (s: string): string => CATALOG.find((c) => c.slug === s)?.el ?? s;
  const lines = orderLines(customer.id, orders, map, server, orderRows, cropRows, cropName);
  const stamp = (): string => new Date().toISOString();
  const [listFailed, setListFailed] = useState(false);   // hata-143n: the order was written but the list could not be read back: said with the existing «something went wrong» text, never a clean «saved» next to a list that cannot show it
  const refreshed = async (o?: KlouvesOrders, m?: Record<string, string>): Promise<void> => { setListFailed(!(await onSaved(o, m))); };
  const changed = async (o: KlouvesOrders, m: Record<string, string>): Promise<void> => { setSaved(false); await refreshed(o, m); };
  // hata-76: a correction or a cancel is an UPDATE of the same server row (SQL 0037's owner policy, audited), or of the sum in this phone's order file before the server is on; nothing is deleted.
  const correct = async (l: OrderLine, n: string): Promise<boolean> => {
    if (l.local) { const r = await changeLocalOrder(db, farm, l.local, n); if (!r.ok) return false; await changed(r.orders, r.map); return true; }
    const row = orderRows.find((r) => r.id === l.key); const b = row && correctCustomerOrder(row, n, stamp());
    if (!b?.ok) return false;
    await put(db, 'customer_orders', b.row, 'update'); await changed(orders, map); return true;
  };
  const cancel = async (l: OrderLine): Promise<void> => {
    if (l.local) { const r = await changeLocalOrder(db, farm, l.local, undefined); if (r.ok) await changed(r.orders, r.map); return; }
    const row = orderRows.find((r) => r.id === l.key); const b = row && cancelCustomerOrder(row, stamp());
    if (b?.ok) { await put(db, 'customer_orders', b.row, 'update'); await changed(orders, map); }
  };
  const { busy, failed, submit: guard } = useSubmit(true);
  const orderId = useRef(crypto.randomUUID());   // ONE id per order: if the write went through but the screen then failed, the next tap writes the SAME row, not a second order
  const submit = async () => {
    setSaved(false);
    if (slug === '') { setErr('crop'); return; }
    if (server) {                                                  // the order is a SERVER row (synced between phones); the screens read it back through loadOrders
      const crop = cropRows.find((c) => c.slug === slug);
      const built = crop ? buildCustomerOrder({ customerId: customer.id, cropId: String(crop.id), crates, day }, farm, new Date().toISOString(), orderId.current) : undefined;
      if (!built?.ok) { setErr(built === undefined ? 'crop' : built.reason === 'day' ? 'day' : 'crates'); return; }
      await put(db, 'customer_orders', built.row, 'insert');
      setErr(undefined); await refreshed(); orderId.current = crypto.randomUUID(); setCrates(''); setSaved(true); return;
    }
    const r = await addLocalOrder(db, farm, { customerId: customer.id, customerName: customer.name, slug, cropName: cropName(slug), day, crates });   // the sum is built from the stored order file, not from this screen's copy
    if (!r.ok) { setErr(r.reason); return; }
    setErr(undefined); await refreshed(r.orders, r.map); setCrates(''); setSaved(true);
  };
  return (
    <section data-testid={compact ? 'order-one-screen' : 'customer-page'}>
      {!compact && <><BackBar onBack={onBack ?? (() => undefined)} testId="customer-back" />
      <h1 tabIndex={-1}>{customer.name}</h1>
      <Card>
        <p data-testid="customer-phone-line">{customer.phone === '' ? t('ui.cust.phone.none') : <a href={telHref(customer.phone)}>{customer.phone}</a>}</p>
        {customer.note !== '' && <p>{customer.note}</p>}
      </Card>
      <h2>{t('ui.cust.neworder')}</h2></>}
      <div class="seg order-crops" role="group" aria-label={t('ui.cust.crop')}>
        {CATALOG.filter((c) => !server || cropRows.some((r) => r.slug === c.slug && !r.deleted_at)).map((c) => <button key={c.slug} aria-pressed={slug === c.slug} data-testid={`order-crop-${c.slug}`} onClick={() => setSlug(c.slug)}>{c.el}</button>)}
      </div>
      <div class="order-pair">
      <label class="field">{t('ui.cust.crates')}<input class="input" inputMode="numeric" value={crates} autoComplete="off" data-testid="order-crates" onInput={(e) => setCrates((e.target as HTMLInputElement).value)} /></label>
      <label class="field">{t('ui.cust.day')}<input class="input" type="date" value={day} data-testid="order-day" onInput={(e) => setDay((e.target as HTMLInputElement).value)} /></label>
      </div>
      {err === 'crates' && <p class="msg error" role="alert" data-testid="order-error">{t('ui.cust.err.crates')}</p>}
      {err === 'day' && <p class="msg error" role="alert" data-testid="order-error">{t('ui.cust.err.day')}</p>}
      {saved && <p class="msg" role="status" data-testid="order-saved">{t('ui.cust.saved')}</p>}
      <SaveFailed failed={failed} />
      <SheetActions><button class="btn" data-testid="order-save" disabled={busy} onClick={() => void guard(submit)}>{t('ui.cust.save')}</button></SheetActions>
      {!compact && <>
      <h2>{t('ui.cust.orders')}</h2>
      {listFailed && <p class="msg error" role="alert" data-testid="orders-list-failed">{t('state.error')}</p>}
      {lines.length === 0 && <p class="muted" data-testid="customer-orders-none">{t('ui.cust.orders.none')}</p>}
      <OrderLines lines={lines} onCorrect={correct} onCancel={cancel} />
      </>}
    </section>
  );
}

/** rk-2b: «Νέα παραγγελία» on the customers list: the customer is one tap on a chip, then the same form (crop, crates, day, save) on the same screen. Nothing else changes: the order is written by the same code as on the customer's own page. */
function NewOrder({ list, onBack, page }: { list: Customer[]; onBack: () => void; page: Omit<Parameters<typeof CustomerPage>[0], 'customer' | 'onBack' | 'compact'> }) {
  const [id, setId] = useState<string | undefined>(undefined);
  const chosen = list.find((c) => c.id === id);
  return (
    <section data-testid="order-new-form">
      <BackBar onBack={onBack} testId="order-new-back" />
      <h1 tabIndex={-1}>{t('ui.cust.neworder')}</h1>
      <div class="seg order-who" role="group" aria-label={t('ui.cust.title')}>
        {(chosen ? [chosen] : list).map((c) => <button key={c.id} aria-pressed={id === c.id} data-testid="order-new-customer" onClick={() => setId(chosen ? undefined : c.id)}>{c.name}</button>)}
      </div>
      {chosen && <CustomerPage {...page} customer={chosen} compact />}
    </section>
  );
}
