import { logRefused, useSubmit } from './useSubmit';
import { SaveFailed } from './SaveFailed';
import { Fragment } from 'preact';
import { useRef, useState } from 'preact/hooks';
import { activeFarm, dataVersion, db } from '../db';
import { t } from '../i18n';
import { formatCrates } from '../i18n/format';
import { addLocalOrder, changeLocalOrder, loadOrders, ordersKey } from '../orders/store';
import { clientIdsOf, customerWeek, ordersOfCustomer, weekCratesByClient } from '../orders/customers';
import { nextDay } from '../orders/tomorrow';
import { athensToday } from '../plantings/planting';
import { CATALOG } from '../crops/catalog';
import { put, putFromStored, putLocal } from '../repo';
import { serverRecordsOn } from '../owner-records/mode';
import { unmovedCustomers } from '../owner-records/migrate';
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
export interface Customer { id: string; name: string; phone: string; note: string; /** hata-196: kept on this phone although the farm is on the server records */ local?: boolean }
const key = (farm: string): string => `customers:${farm}`;
const EMPTY: KlouvesOrders = { products: [], weeks: {}, skipped: 0, days: {}, clients: [] };

export async function loadCustomers(farm: string, server: boolean): Promise<Customer[]> {
  if (server) {
    const rows = (await db.customers.where('farm_id').equals(farm).toArray()).filter((c) => !c.deleted_at).map((c) => ({ id: String(c.id), name: String(c.name), phone: String(c.phone ?? ''), note: String(c.note ?? '') }));
    return [...rows, ...(await unmovedCustomers(db, farm)).map((c) => ({ ...c, local: true }))];
  }
  return ((await db.settings.get(key(farm)))?.value as Customer[] | undefined) ?? [];
}

export function Customers({ onBack, onOrders }: { onBack: () => void; onOrders?: () => void }) {
  const farm = activeFarm.value;
  const [list, setList] = useState<Customer[] | undefined>(undefined);
  const [orders, setOrders] = useState<KlouvesOrders>(EMPTY);
  const [map, setMap] = useState<Record<string, string>>({});
  const [file, setFile] = useState<KlouvesOrders>(EMPTY);   // the order file as stored (no server rows): an unmoved customer's own lines are read and changed there
  const [adding, setAdding] = useState(false);
  const [server, setServer] = useState(false);
  const crops = useRows('crops');
  const orderRows = useRows('customer_orders');
  const [open, setOpen] = useState<string | undefined>(undefined);
  const [listFailed, setListFailed] = useState(false);   // hata-193: the new customer was written but the list could not be read back
  const reload = async () => { const on = await serverRecordsOn(db, farm); setServer(on); const o = await loadOrders(db, farm); setOrders(o.orders ?? EMPTY); setMap(o.map); setFile(((await db.settings.get(ordersKey(farm)))?.value as KlouvesOrders | undefined) ?? EMPTY); setList(await loadCustomers(farm, on)); setListFailed(false); };      // loadOrders first: it moves the local records to the server tables once, when the owner confirmed 0037
  const read = useRead(reload, [farm]);   // hata-149 part 2: an unread list is not «no customers»: «add» would write the one new customer over the stored list, so it waits for the read
  const week = weekCratesByClient(orders, athensToday(new Date()) ?? '');
  const weekLine = (client: string): string => { const n = week.get(client); return n === undefined ? '' : t('ui.cust.week', { n: formatCrates(n) }); };
  const ownIds = (list ?? []).map((c) => c.id);
  const ownWeek = (id: string): string => { const w = customerWeek(orders, week, id, ownIds); return w.kind === 'crates' ? t('ui.cust.week', { n: formatCrates(w.n) }) : w.kind === 'none' ? '' : t('value.unknown'); };   // unmatched = «άγνωστο», never «—»
  const unmatched = ownIds.filter((id) => customerWeek(orders, week, id, ownIds).kind === 'unknown').length;
  const imported = (orders.clients ?? []).filter((c) => !c.id.startsWith('own:') && !ownIds.includes(c.id));      // a client the list already owns is shown once, under its own row
  const shown = (list ?? []).find((c) => c.id === open);
  if (shown) return <CustomerPage customer={shown} orders={shown.local ? file : orders} map={map} onBack={() => { setOpen(undefined); dataVersion.value++; }} server={server} cropRows={crops.rows ?? []} orderRows={orderRows.rows ?? []} unread={server && orderRows.failed} farm={farm} onSaved={async (o, m) => { if (shown.local && o) { setFile(o); setMap(m ?? map); } else if (!server && o) { setOrders(o); setMap(m ?? map); } dataVersion.value++; try { await reload(); return true; } catch (e) { logRefused(e); return false; } }} />;   // hata-143n: the WRITE is already done (a phone-only change is written from storage by `store.ts`); what was written is shown at once, and a refused read-back after it is logged and said, never reported as «not saved»
  // hata-193: a new customer is written ONCE. `put` can reject AFTER its transaction landed (the sync counters are read next), and the list read-back can be refused: neither is «not saved».
  const addCustomer = async (c: Customer): Promise<void> => {
    if (server) {
      const r = buildCustomer({ name: c.name, phone: c.phone, note: c.note }, farm, new Date().toISOString(), c.id);
      if (!r.ok) throw new Error(`customer refused: ${r.reason}`);   // hata-195: nothing is written, so the form stays with what was typed and says so (the save-failed path)
      await put(db, 'customers', r.row, 'insert').catch(async (e) => { const at = await db.customers.get(c.id); if (!at || ['name', 'phone', 'note'].some((f) => (at[f] ?? '') !== (r.row[f] ?? ''))) throw e; logRefused(e); });   // «written» only if the stored row says what was typed
      dataVersion.value++;
    } else await putLocal(db, key(farm), [...(list ?? []), c]);
    setList([...(list ?? []).filter((x) => x.id !== c.id), c]);   // shown at once: the next phone-only save is built from this list
    try { await reload(); } catch (e) { logRefused(e); setListFailed(true); }
    setAdding(false);
  };
  if (adding) return <NewCustomer onBack={() => { setAdding(false); read.retry(); }} onSave={addCustomer} />;   // hata-194: a form left unsaved may still have written its row (said «not saved»): the list is read again, an unread one is not «no customers»
  return (
    <section data-testid="customers">
      <BackBar onBack={onBack} testId="customers-back" />
      <h1 tabIndex={-1}>{t('ui.cust.title')}</h1>
      {read.failed ? <div data-testid="customers-unread"><ErrorState onRetry={read.retry} /></div> : read.loaded && <>
      {listFailed && <p class="msg error" role="alert" data-testid="customers-list-failed">{t('state.error')}</p>}
      {list !== undefined && list.length === 0 && imported.length === 0 && <p class="muted" data-testid="customers-none">{t('ui.cust.none')}</p>}
      {(list ?? []).map((c) => <Fragment key={c.id}><ListRow testid="customer" heading={c.name} meta={[c.phone === '' ? t('ui.cust.phone.none') : c.phone, ownWeek(c.id)].filter((x) => x !== '').join(' · ')} onClick={() => setOpen(c.id)} />{c.local && <p class="muted">{t('ui.cust.local')}</p>}</Fragment>)}
      {unmatched > 0 && onOrders && <button class="btn secondary" data-testid="customers-match" onClick={onOrders}>{t('orders.map.toggle', { n: unmatched })}</button>}
      {imported.map((c) => <ListRow key={c.id} testid="customer-imported" heading={c.name} meta={[t('ui.cust.imported'), weekLine(c.id)].filter((x) => x !== '').join(' · ')} />)}
      <button class="btn" data-testid="customer-add" onClick={() => setAdding(true)}>{t('ui.cust.add')}</button>
      </>}
      {!server && <p class="muted">{t('ui.cust.local')}</p>}
    </section>
  );
}

/** hata-76: what the client page lists (`fileOwn`, hata-196: an unmoved customer's lines are in the file also on the server path; `orders` is then the stored file). On the server path an own order is its server row (with its status; a cancelled one stays in the list); the Κλούβες import lines come from the order file. On the phone-only path an own line is a sum of the
 * order file (`local` says which) and the lines cancelled there are read from its `cancelled` list (hata-80: also on the server path, read-only history of what was cancelled on this phone before the move). Imported lines are shown but cannot be changed here. */
export function orderLines(customerId: string, orders: KlouvesOrders, map: Record<string, string>, server: boolean, rows: readonly import('../db/schema').Row[], cropRows: readonly import('../db/schema').Row[], cropName: (slug: string) => string, fileOwn = !server): OrderLine[] {
  const ids = clientIdsOf(customerId);
  const fromFile: OrderLine[] = ordersOfCustomer(orders, map, customerId).filter((o) => fileOwn || !o.client.startsWith('own:')).map((o) => ({ key: `${o.d}|${o.client}|${o.product}`, d: o.d, crop: cropName(o.slug), n: o.n, status: 'open' as const, own: o.client.startsWith('own:'), local: { d: o.d, client: o.client, product: o.product } }));
  const gone: OrderLine[] = (orders.cancelled ?? []).filter((c) => ids.includes(c.client) && (map[c.product] ?? '') !== '').map((c, i) => ({ key: `x${i}|${c.d}|${c.product}`, d: c.d, crop: cropName(map[c.product] ?? ''), n: c.n, status: 'cancelled' as const, own: false }));
  const fromServer: OrderLine[] = !server ? [] : rows.filter((r) => r.customer_id === customerId && !r.deleted_at).map((r) => ({ key: String(r.id), d: String(r.for_day), crop: cropName(String(cropRows.find((c) => c.id === r.crop_id)?.slug ?? '')), n: Number(r.crates_str), status: r.status === 'cancelled' ? 'cancelled' as const : r.status === 'sent' ? 'sent' as const : 'open' as const, own: true }));
  return [...fromServer, ...fromFile, ...gone].sort((a, b) => b.d.localeCompare(a.d));
}

/** dt-5 (78): the number as typed is shown; the link keeps only digits and a leading «+». */
export const telHref = (phone: string): string => 'tel:' + phone.replace(/(?!^\+)[^\d]/g, '');

function NewCustomer({ onBack, onSave }: { onBack: () => void; onSave: (c: Customer) => Promise<void> }) {
  const [name, setName] = useState(''); const [phone, setPhone] = useState(''); const [note, setNote] = useState(''); const [bad, setBad] = useState(false);
  const { busy, failed, submit: guard } = useSubmit(true);   // hata-143d: a refused save keeps the typed name, phone and note, and says so
  const customerId = useRef(crypto.randomUUID());   // ONE id per new customer: a second tap writes the SAME row, never a second one
  const submit = async () => { if (name.trim() === '') { setBad(true); return; } await onSave({ id: customerId.current, name: name.trim(), phone: phone.trim(), note: note.trim() }); };
  return (
    <section data-testid="customer-new">
      <BackBar onBack={onBack} testId="customer-new-back" />
      <h1 tabIndex={-1}>{t('ui.cust.add')}</h1>
      <label class="field">{t('ui.cust.name')}<input class="input" data-kind="name" value={name} autoComplete="off" data-testid="customer-name" onInput={(e) => setName((e.target as HTMLInputElement).value)} /></label>
      {bad && <p class="msg error" role="alert" data-testid="customer-name-error">{t('ui.cust.err.name')}</p>}
      <label class="field">{t('ui.cust.phone')}<input class="input" type="tel" value={phone} autoComplete="off" data-testid="customer-phone" onInput={(e) => setPhone((e.target as HTMLInputElement).value)} /></label>
      <label class="field">{t('ui.cust.note')}<input class="input" value={note} maxLength={2000} autoComplete="off" data-testid="customer-note" onInput={(e) => setNote((e.target as HTMLInputElement).value)} /></label>
      <SaveFailed failed={failed} />
      <SheetActions><button class="btn" data-testid="customer-save" disabled={busy} onClick={() => void guard(submit)}>{t('ui.cust.save')}</button></SheetActions>
    </section>
  );
}

function CustomerPage({ customer, orders, map, onBack, onSaved, server, cropRows, orderRows, unread, farm }: { customer: Customer; orders: KlouvesOrders; map: Record<string, string>; onBack: () => void; onSaved: (o?: KlouvesOrders, m?: Record<string, string>) => Promise<boolean>; server: boolean; cropRows: readonly import('../db/schema').Row[]; orderRows: readonly import('../db/schema').Row[]; /** hata-197: the stored orders could not be read: not «no orders» */ unread: boolean; farm: string }) {
  const today = athensToday(new Date()) ?? '';
  const [slug, setSlug] = useState(''); const [crates, setCrates] = useState(''); const [day, setDay] = useState(nextDay(today));
  const [err, setErr] = useState<'crates' | 'day' | 'crop' | undefined>(undefined); const [saved, setSaved] = useState(false);
  const cropName = (s: string): string => CATALOG.find((c) => c.slug === s)?.el ?? s;
  const toServer = server && !customer.local;   // hata-196: never a server order for a customer the server does not have
  const lines = orderLines(customer.id, orders, map, server, orderRows, cropRows, cropName, !toServer);
  const stamp = (): string => new Date().toISOString();
  const [listFailed, setListFailed] = useState(false);   // hata-143n: the order was written but the list could not be read back: said with the existing «something went wrong» text, never a clean «saved» next to a list that cannot show it
  const refreshed = async (o?: KlouvesOrders, m?: Record<string, string>): Promise<void> => { setListFailed(!(await onSaved(o, m))); };
  const changed = async (o: KlouvesOrders, m: Record<string, string>): Promise<void> => { setSaved(false); await refreshed(o, m); };
  // hata-76: a correction or a cancel is an UPDATE of the same server row (SQL 0037's owner policy, audited), or of the sum in this phone's order file before the server is on; nothing is deleted.
  // hata-201: the row on screen may be older than storage (a pull since the list was read). The change is built from the STORED row, inside the write's transaction.
  // hata-198 (as hata-197): the write can reject AFTER the change landed. «written» only if the stored row is this change (`updated_at`: the same count typed again is not); if not, the list is read again and the refusal stands.
  const update = async (id: string, make: (stored: import('../db/schema').Row) => ReturnType<typeof cancelCustomerOrder>): Promise<{ stored?: import('../db/schema').Row; built?: ReturnType<typeof cancelCustomerOrder> }> => {
    let stored: import('../db/schema').Row | undefined; let built: ReturnType<typeof cancelCustomerOrder> | undefined;
    await putFromStored(db, 'customer_orders', id, (at) => { stored = at; built = at && make(at); return built?.ok ? built.row : undefined; }).catch(async (e) => {
      const row = built?.ok ? built.row : undefined;
      const at = await db.customer_orders.get(id).catch(() => undefined);
      if (!row || !at || ['customer_id', 'crop_id', 'crates_str', 'for_day', 'status', 'deleted_at', 'updated_at'].some((f) => at[f] !== row[f])) { await changed(orders, map); throw e; }
      logRefused(e);
    });
    await changed(orders, map);   // also when nothing was written: the line then shows what is stored
    return { stored, built };
  };
  const correct = async (l: OrderLine, n: string): Promise<boolean> => {
    if (l.local) {
      const r = await changeLocalOrder(db, farm, l.local, n);
      if (r.ok) { await changed(r.orders, r.map); return true; }
      if (r.reason === 'crates') return false;
      await refreshed(); throw new Error('order not corrected: the line is not in the order file');   // hata-200: not a wrong number; nothing was written
    }
    const { stored, built } = await update(l.key, (at) => correctCustomerOrder(at, n, stamp()));
    if (built?.ok) return true;
    if (built?.reason === 'crates') return false;
    throw new Error(`order not corrected: ${String(stored?.status)}`);   // hata-200: the order is no longer open: not a wrong number
  };
  const cancel = async (l: OrderLine): Promise<void> => {
    if (l.local) {
      const at = l.local; const r = await changeLocalOrder(db, farm, at, undefined);
      if (r.ok) { await changed(r.orders, r.map); return; }
      // hata-200: the line is not in the stored file any more. It is said «cancelled» only if it was cancelled there AFTER this screen read the file (an earlier cancel of the same day, customer and crop does not count).
      const times = (o?: KlouvesOrders): number => (o?.cancelled ?? []).filter((c) => c.d === at.d && c.client === at.client && c.product === at.product).length;
      const now = (await db.settings.get(ordersKey(farm)))?.value as KlouvesOrders | undefined;
      setSaved(false); await refreshed();
      if (times(now) <= times(orders)) throw new Error('order not cancelled: the line is not in the order file');
      return;
    }
    const { stored, built } = await update(l.key, (at) => cancelCustomerOrder(at, stamp()));
    if (!built?.ok && stored?.status !== 'cancelled') throw new Error(`order not cancelled: ${String(stored?.status)}`);   // hata-199: nothing was written, so it is not said done; a row already cancelled is
  };
  const { busy, failed, submit: guard } = useSubmit(true);
  const orderId = useRef(crypto.randomUUID());   // ONE id per order: if the write went through but the screen then failed, the next tap writes the SAME row, not a second order
  const submit = async () => {
    setSaved(false);
    if (slug === '') { setErr('crop'); return; }
    if (toServer) {                                                // the order is a SERVER row (synced between phones); the screens read it back through loadOrders
      const crop = cropRows.find((c) => c.slug === slug);
      const built = crop ? buildCustomerOrder({ customerId: customer.id, cropId: String(crop.id), crates, day }, farm, new Date().toISOString(), orderId.current) : undefined;
      if (!built?.ok) { setErr(built === undefined ? 'crop' : built.reason === 'day' ? 'day' : 'crates'); return; }
      if (unread) { await refreshed(); throw new Error('order list unread: nothing written'); }   // bekçi note 3 on PR 1531: an order that may already be there cannot be seen; the list is read again first
      // hata-197 (as hata-193): `put` can reject AFTER its transaction landed. «written» only if the stored row says what this form says; either way the list is read again, so a row that is there is shown.
      await put(db, 'customer_orders', built.row, 'insert').catch(async (e) => {
        const at = await db.customer_orders.get(orderId.current).catch(() => undefined);
        if (!at || ['customer_id', 'crop_id', 'crates_str', 'for_day', 'status', 'deleted_at'].some((f) => at[f] !== built.row[f])) { await refreshed(); throw e; }
        logRefused(e);
      });
      setErr(undefined); await refreshed(); orderId.current = crypto.randomUUID(); setCrates(''); setSaved(true); return;
    }
    const r = await addLocalOrder(db, farm, { customerId: customer.id, customerName: customer.name, slug, cropName: cropName(slug), day, crates });   // the sum is built from the stored order file, not from this screen's copy
    if (!r.ok) { setErr(r.reason); return; }
    setErr(undefined); await refreshed(r.orders, r.map); setCrates(''); setSaved(true);
  };
  return (
    <section data-testid="customer-page">
      <BackBar onBack={onBack} testId="customer-back" />
      <h1 tabIndex={-1}>{customer.name}</h1>
      <Card>
        <p data-testid="customer-phone-line">{customer.phone === '' ? t('ui.cust.phone.none') : <a href={telHref(customer.phone)}>{customer.phone}</a>}</p>
        {customer.note !== '' && <p>{customer.note}</p>}
      </Card>
      {customer.local && <p class="muted">{t('ui.cust.local')}</p>}
      <h2>{t('ui.cust.neworder')}</h2>
      <div class="seg two" role="group" aria-label={t('ui.cust.crop')}>
        {CATALOG.filter((c) => !toServer || cropRows.some((r) => r.slug === c.slug && !r.deleted_at)).map((c) => <button key={c.slug} aria-pressed={slug === c.slug} data-testid={`order-crop-${c.slug}`} onClick={() => setSlug(c.slug)}>{c.el}</button>)}
      </div>
      <label class="field">{t('ui.cust.crates')}<input class="input" inputMode="numeric" value={crates} autoComplete="off" data-testid="order-crates" onInput={(e) => setCrates((e.target as HTMLInputElement).value)} /></label>
      <label class="field">{t('ui.cust.day')}<input class="input" type="date" value={day} data-testid="order-day" onInput={(e) => setDay((e.target as HTMLInputElement).value)} /></label>
      {err === 'crates' && <p class="msg error" role="alert" data-testid="order-error">{t('ui.cust.err.crates')}</p>}
      {err === 'day' && <p class="msg error" role="alert" data-testid="order-error">{t('ui.cust.err.day')}</p>}
      {saved && <p class="msg" role="status" data-testid="order-saved">{t('ui.cust.saved')}</p>}
      <SaveFailed failed={failed} />
      <SheetActions><button class="btn" data-testid="order-save" disabled={busy} onClick={() => void guard(submit)}>{t('ui.cust.save')}</button></SheetActions>
      <h2>{t('ui.cust.orders')}</h2>
      {(listFailed || unread) && <p class="msg error" role="alert" data-testid="orders-list-failed">{t('state.error')}</p>}
      {lines.length === 0 && !unread && <p class="muted" data-testid="customer-orders-none">{t('ui.cust.orders.none')}</p>}
      <OrderLines lines={lines} onCorrect={correct} onCancel={cancel} />
    </section>
  );
}
