import { useEffect, useState } from 'preact/hooks';
import { activeFarm, dataVersion, db } from '../db';
import { t } from '../i18n';
import { formatCrates, formatQty } from '../i18n/format';
import { copyText, dispatchDay, dispatchText } from '../orders/dispatch';
import { loadOrders } from '../orders/store';
import { cropFacts, cratesOf } from '../orders/gap';
import { cutTodayBySlug, nextDay } from '../orders/tomorrow';
import { athensToday } from '../plantings/planting';
import { loadDestinations } from '../stock/destination';
import { loadOuts, markLoaded, outBySlug, outKey, undoLoaded, type OutRecord } from '../stock/store-out';
import { storeStock } from '../stock/store-stock';
import type { KlouvesOrders } from '../orders/klouves';
import { CropIcon, DetailSheet, ListRow, SheetFact } from './ds';
import { nameOf } from './screens';
import { registerSheet, type SheetProps } from './sheets';
import { useRows } from './useRows';
import { Icon } from './icons/Icon';
import { FactsLine } from './LoadFacts';

// «Αύριο φεύγουν» → one crop: who ordered it tomorrow (per customer), what the STORE holds against the total (only crates whose record says «store»; old records without a destination are listed apart, never added),
// and a text to copy for the driver. Information only: nothing is decided and no stock is moved here.
function TomorrowSheet({ id: rawId, close }: SheetProps) {
  const [id, forDay] = rawId.split('|') as [string, string | undefined];   // «slug» = tomorrow's customers; «slug|YYYY-MM-DD» = the day the loads line named (today, before 12:00)
  const farm = activeFarm.value;
  const crops = useRows('crops'); const plantings = useRows('plantings'); const harvests = useRows('job_harvest');
  // hata-190: each answer kept on the phone is read on its own; a refused one is undefined = «unknown», never an empty or an older answer
  const [data, setData] = useState<{ read: { orders: KlouvesOrders | undefined; map: Record<string, string> } | undefined; dest: Awaited<ReturnType<typeof loadDestinations>> | undefined; outs: Record<string, OutRecord> | undefined } | undefined>(undefined);
  const [msg, setMsg] = useState('');
  useEffect(() => {
    let live = true; const none = (): undefined => undefined;
    void (async () => { const read = await loadOrders(db, farm).catch(none); const dest = await loadDestinations(db, farm).catch(none); const outs = await loadOuts(db, farm).catch(none); if (live) setData({ read, dest, outs }); })();
    return () => { live = false; };
  }, [farm, dataVersion.value]);
  if (!data || !crops.rows || !plantings.rows || !harvests.rows) return null;
  const crop = crops.rows.find((c) => c.slug === id);
  const today = athensToday(new Date()) ?? '';
  const day = forDay !== undefined && /^\d{4}-\d{2}-\d{2}$/.test(forDay) ? forDay : nextDay(today);
  const { read, dest, outs } = data; const ordersUnread = !read;
  const clients = dispatchDay(read?.orders, read?.map ?? {}, day).map((c) => ({ ...c, items: c.items.filter((i) => i.slug === id) })).map((c) => ({ ...c, total: c.items.reduce((a, i) => a + i.qty, 0) })).filter((c) => c.items.length > 0);
  const ordered = clients.reduce((a, c) => a + c.total, 0);
  const line = dest && outs ? storeStock(today, harvests.rows, plantings.rows, crops.rows, dest, outBySlug(outs)).find((l) => l.slug === id) : undefined;
  const facts = cropFacts(id, ordered, cratesOf(cutTodayBySlug(today, harvests.rows, plantings.rows, crops.rows), id), line, undefined);   // hata-67: the SAME function the board uses; the sheet has no shortfall verdict of its own
  const inStore = facts.inStore;                                                       // what the store holds after the loads already confirmed
  const toggleLoaded = async (client: string, crates: number) => {
    if (!outs) return;
    if (Object.hasOwn(outs, outKey(day, client, id))) await undoLoaded(db, farm, day, client, id);
    else await markLoaded(db, farm, { day, client, slug: id, crates, at: new Date().toISOString() });
    dataVersion.value++;   // the effect above reads again
  };
  const txt = dispatchText(clients, { header: nameOf(crop ?? {}) || id, total: (q) => t('ui.tom.title') + ': ' + q });
  const copy = async () => { const r = await copyText(txt, { share: typeof navigator.share === 'function' ? (d) => navigator.share(d) : undefined, clipboard: navigator.clipboard }); setMsg(r === 'copied' || r === 'shared' ? t('ui.tom.copied') : r === 'manual' ? t('ui.tom.manual') : ''); };
  return (
    <DetailSheet heading={nameOf(crop ?? {}) || id} icon={<CropIcon slug={id} size="calc(var(--tile) - var(--sp-16))" />} onClose={close} testid="tomorrow-sheet">
      <h3>{t('ui.tom.customers')}</h3>
      {ordersUnread && <p class="ds-muted">{t('loads.store.unknown')}</p>}
      {clients.map((c) => <div key={c.clientId}><ListRow testid="tomorrow-customer" heading={c.name} meta={t('ui.store.crates', { n: formatCrates(c.total) })} /><LoadButton done={outs && Object.hasOwn(outs, outKey(day, c.clientId, id))} onToggle={() => void toggleLoaded(c.clientId, c.total)} /></div>)}
      <span data-testid="tomorrow-store"><SheetFact name={t('ui.store.title')} value={inStore === undefined ? undefined : t('ui.tom.store', { n: formatQty(inStore) })} unknown={dest && outs ? t('ui.tom.store.none') : t('loads.store.unknown')} /></span>
      <p><FactsLine facts={facts} orderedUnread={ordersUnread} /></p>
      {line !== undefined && line.unknown > 0 && <p class="ds-muted">{t('ui.tom.old', { n: formatQty(line.unknown) })}</p>}
      {!ordersUnread && <button class="btn" data-testid="tomorrow-copy" onClick={() => void copy()}>{t('ui.tom.copy')}</button>}
      {msg !== '' && <p class="msg" role="status">{msg}</p>}
    </DetailSheet>
  );
}
/** `done` undefined: whether this was loaded could not be read, so nothing is marked or undone. */
function LoadButton({ done, onToggle }: { done: boolean | undefined; onToggle: () => void }) {
  return <button type="button" class={done ? 'btn secondary' : 'btn'} aria-pressed={done} disabled={done === undefined} data-testid="tomorrow-loaded" onClick={onToggle}>{done && <span class="btn-ico" aria-hidden="true"><Icon name="check" size="var(--icon-sm)" /></span>}{done ? t('ui.out.done') : t('ui.out.loaded')}</button>;
}
registerSheet('tomorrow', TomorrowSheet);
