import type { ComponentChildren } from 'preact';
import { useState } from 'preact/hooks';
import { activeFarm, dataVersion, db } from '../db';
import { importOrders, saveMap } from '../orders/store';
import { CATALOG, cropName } from '../crops/catalog';
import { fmtDay, lang, t, tn } from '../i18n';
import { formatCrates, formatQty } from '../i18n/format';
import { cratesByCrop, mondayOf, weekUpTo, parseBackup, suggestCropMap, type KlouvesOrders } from '../orders/klouves';
import { sowHint, supplyByCrop, type SowHint } from '../orders/available';
import { copyText, dispatchDay, dispatchText } from '../orders/dispatch';
import { athensToday } from '../plantings/planting';
import { SaveFailed } from './SaveFailed';
import { useSubmit } from './useSubmit';
import { anyFailed, useRows } from './useRows';
import type { LoadsData } from './LoadsBoard';

const SOW_TEXT: Record<SowHint, () => string> = { ready: () => '', held: () => t('orders.sow.held'), unknown: () => '', none: () => t('orders.sow.none') };
const DAY = 86_400_000;
/** For the plural word only: one crate or less reads «κλούβα», anything above it «κλούβες» (1½ κλούβες, ½ κλούβα). */
const oneOrMore = (n: number): number => (n <= 1 ? 1 : 2);
const shiftDay = (iso: string, d: number): string => new Date(Date.parse(`${iso}T12:00:00Z`) + d * DAY).toISOString().slice(0, 10);
/** One day style (dt-3): «Δευ 23 Νοε». The text copied for the driver uses plain spaces. */
const dayLabel = (iso: string): string => fmtDay(iso);
const crates = (v: number | undefined): string => (v === undefined ? t('value.unknown') : formatCrates(v));
const COPY_NOTE = { shared: '', copied: 'dispatch.copied', manual: 'dispatch.manual', cancelled: '' } as const;

/** Παραγγελίες (dv-11) → the dispatch per client, then the import with the available crates. `top` and `afterDispatch` are the blocks the tab puts around the dispatch (the loads board; the store and the customers row): the Κλούβες backup (read by hand, one way), what is ordered per crop, and what can be cut now. Waiting-period-held plantings never count as supply. */
export function Orders({ data, top, afterDispatch }: { data: LoadsData | undefined; top?: ComponentChildren; afterDispatch?: ComponentChildren }) {
  // hata-150: the import and the matching come from the SAME read as the loads board above the dispatch (the tab reads it once and hands it to both), so the board and the dispatch card are drawn in one commit and one never slides under the other.
  // The own read this screen had arrived a few ms before the board's and pushed the card down by the board's height (~297 px) under a press in flight (q-2y). A matching chosen on this screen holds only for that read: the next read replaces it.
  const [edit, setEdit] = useState<{ on: LoadsData | undefined; map: Record<string, string> } | undefined>(undefined);
  const [kept, setKept] = useState<{ orders: KlouvesOrders | undefined; map: Record<string, string> } | undefined>(undefined);      // what the import just wrote: shown only while the re-read is refused (as before), never ahead of the board
  const refused = data?.failed.orders === true;
  const orders: KlouvesOrders | undefined = refused ? kept?.orders : data?.orders;
  const map: Record<string, string> = refused ? kept?.map ?? {} : edit !== undefined && edit.on === data ? edit.map : data?.map ?? {};
  const [bad, setBad] = useState(false); const [note, setNote] = useState(0); const [mapFailed, setMapFailed] = useState(false);
  const crops = useRows('crops'); const plantings = useRows('plantings'); const links = useRows('job_plantings'); const sprays = useRows('job_spray'); const harvests = useRows('job_harvest'); const labels = useRows('label_uses');
  const { failed: importFailed, submit } = useSubmit(true);   // hata-143i: a refused import is said, never an unhandled rejection
  const [offset, setOffset] = useState(0); const [copied, setCopied] = useState<keyof typeof COPY_NOTE | ''>('');
  const farm = activeFarm.value;
  const load = async (file: File | undefined) => {
    if (!file) return;
    const parsed = parseBackup(await file.text());
    if (!parsed.ok) { setBad(true); return; }
    if (activeFarm.value !== farm) return;      // the farm was switched while the file was read: nothing is shown or saved under the wrong farm
    const next = { ...suggestCropMap(parsed.orders.products), ...map };
    const written = await importOrders(db, farm, parsed.orders, next);      // the phone's own lines and cancelled list are carried over (hata-80)
    setBad(false); setNote(parsed.orders.skipped); setKept({ orders: written, map: next });
    dataVersion.value++;      // the tab's one read picks up the import (hata-150: nothing is drawn from `kept` ahead of the board)
  };
  const choose = async (productId: string, slug: string) => {
    const next = { ...map }; if (slug) next[productId] = slug; else delete next[productId];
    try { await saveMap(db, farm, next); } catch { setMapFailed(true); return; }      // hata-143c: the matching changes on screen only once it is stored; a refused write leaves it as it was and says so
    setMapFailed(false); setEdit({ on: data, map: next });
  };
  const today = athensToday(new Date()) ?? '';
  const thisWeek = mondayOf(today);
  const lastWeek = thisWeek === undefined ? undefined : mondayOf(new Date(Date.parse(`${thisWeek}T00:00:00Z`) - DAY).toISOString().slice(0, 10));
  const now = cratesByCrop(thisWeek === undefined ? undefined : orders?.weeks[thisWeek], map);
  const sameDay = (new Date(`${today}T00:00:00Z`).getUTCDay() + 6) % 7;      // today's place in the week, 0 = Monday (calendar part, no rounding): last week is counted only up to it (like with like)
  const before = cratesByCrop(lastWeek === undefined || !orders ? undefined : weekUpTo(orders, lastWeek, sameDay), map);
  const supply = supplyByCrop(new Date().toISOString(), crops.rows ?? [], plantings.rows ?? [], links.rows ?? [], sprays.rows ?? [], harvests.rows ?? [], labels.rows ?? [], anyFailed(crops, plantings, links, sprays, labels));      // hata-129: a table that could not be read makes every crop's supply unknown, never free
  const slugs = CATALOG.filter((c) => now.bySlug[c.slug] !== undefined || before.bySlug[c.slug] !== undefined);
  const date = shiftDay(today, offset);
  const clients = dispatchDay(orders, map, date);
  const dispatchTxt = dispatchText(clients, { header: t('dispatch.header', { day: dayLabel(date).replace(/\u00A0/g, ' ') }), total: (q, n) => tn('dispatch.total', oneOrMore(n), { q }) });
  const copy = async () => setCopied(await copyText(dispatchTxt, { share: typeof navigator.share === 'function' ? (d) => navigator.share(d) : undefined, clipboard: navigator.clipboard }));
  const heldSlug = (slug: string | undefined): boolean => { const s = slug === undefined ? undefined : supply[slug]; return s !== undefined && s.free === 0 && (s.unreadable === true || s.held + s.unknown > 0); }; // nothing free but something held or unknown: shown in red, never counted as supply
  const weeksAhead = thisWeek === undefined ? [] : [0, 1, 2, 3].map((k) => shiftDay(thisWeek, 7 * k));
  const perWeek = weeksAhead.map((w) => cratesByCrop(orders?.weeks[w], map));
  const fourSlugs = CATALOG.filter((c) => perWeek.some((w) => w.bySlug[c.slug] !== undefined));
  const unmapped = new Set([...now.unmapped, ...before.unmapped]).size;
  return (
    <section data-testid="orders">
      {top}
      {orders?.days && (
        <section data-testid="dispatch">
          <h2>{t('dispatch.title')}</h2>
          <div class="seg dispatch-days" data-testid="dispatch-days">
            <button aria-label={t('dispatch.prev')} data-testid="dispatch-prev" onClick={() => { setOffset(offset - 1); setCopied(''); }}>{t('dispatch.prev.mark')}</button>
            <button aria-pressed={offset === 0} data-testid="dispatch-today" onClick={() => { setOffset(0); setCopied(''); }}>{t('dispatch.today')}</button>
            <button aria-pressed={offset === 1} data-testid="dispatch-tomorrow" onClick={() => { setOffset(1); setCopied(''); }}>{t('dispatch.tomorrow')}</button>
            <button aria-label={t('dispatch.next')} data-testid="dispatch-next" onClick={() => { setOffset(offset + 1); setCopied(''); }}>{t('dispatch.next.mark')}</button>
          </div>
          <p class="muted" data-testid="dispatch-date">{dayLabel(date)}</p>
          {clients.length === 0 && <p class="muted" data-testid="dispatch-none">{t('dispatch.none')}</p>}
          {clients.map((c) => (
            <div class="card" key={c.clientId} data-testid="dispatch-client">
              <strong>{c.name}</strong>{c.twin && c.source === 'klouves' && <span class="badge unsigned" data-testid="dispatch-twin">{t('ui.cust.imported')}</span>}
              {c.items.map((i) => (
                <small key={i.productId} data-testid="dispatch-item">{t('dispatch.line', { name: i.name, qty: formatCrates(i.qty) })}{i.slug === undefined && <span class="badge unsigned">{t('dispatch.unmapped')}</span>}{heldSlug(i.slug) && <span class="badge blocked" data-testid="dispatch-held">{t('dispatch.held')}</span>}</small>
              ))}
              <small data-testid="dispatch-client-total">{tn('dispatch.total', oneOrMore(c.total), { q: formatCrates(c.total) })}</small>
            </div>
          ))}
          {clients.length > 0 && <button class="btn" data-testid="dispatch-copy" onClick={() => void copy()}>{t('dispatch.copy')}</button>}
          {copied !== '' && COPY_NOTE[copied] !== '' && <p class="msg" role="status" data-testid="dispatch-copied">{t(COPY_NOTE[copied])}</p>}
          {copied === 'manual' && <textarea class="input" readOnly rows={6} value={dispatchTxt} data-testid="dispatch-text" onFocus={(e) => (e.target as HTMLTextAreaElement).select()} />}
        </section>
      )}
      {afterDispatch}
      <h2>{t('orders.title')}</h2>
      <p class="muted">{t('orders.note')}</p>
      <label class="btn secondary">{t('orders.import')}<input type="file" accept=".json,application/json" hidden data-testid="orders-file" onChange={(e) => { const el = e.target as HTMLInputElement; const f = el.files?.[0]; el.value = ''; void submit(() => load(f)); }} /></label>
      <SaveFailed failed={importFailed} />
      {bad && <p class="msg error" role="alert" data-testid="orders-bad">{t('orders.bad')}</p>}
      {note > 0 && <p class="muted" role="status" data-testid="orders-skipped">{t('orders.skipped', { n: formatQty(note) })}</p>}
      {orders && !orders.days && <p class="muted" data-testid="dispatch-reimport">{t('dispatch.reimport')}</p>}
      {orders && weeksAhead.length > 0 && fourSlugs.length > 0 && (
        <section data-testid="fourweeks">
          <h2>{t('ui.fw.title')}</h2>
          <div class="fw-grid" role="table">
            <div class="fw-row" role="row"><span /> {weeksAhead.map((w) => <strong key={w} role="columnheader" data-testid="fourweeks-head" aria-label={dayLabel(w)}><span>{dayLabel(w).split('\u00A0')[0]}</span> <span>{dayLabel(w).split('\u00A0').slice(1).join('\u00A0')}</span></strong>)}</div>
            {fourSlugs.map((c) => (
              <div class="fw-row" role="row" key={c.slug} data-testid="fourweeks-row">
                <span role="rowheader">{cropName(c, lang.value)}</span>
                {perWeek.map((w, i) => <span key={weeksAhead[i]} role="cell" data-testid="fourweeks-cell">{w.bySlug[c.slug] === undefined ? t('ui.fw.none') : crates(w.bySlug[c.slug])}</span>)}
              </div>
            ))}
          </div>
          <p class="muted">{t('ui.fw.note')}</p>
        </section>
      )}
      {!orders && <p class="muted" data-testid="orders-empty">{t('orders.empty')}</p>}
      {orders && slugs.length === 0 && <p class="muted" data-testid="orders-none">{t('orders.none')}</p>}
      {slugs.map((c) => {
        const s = supply[c.slug];
        const hint = sowHint(s);
        return (
          <section class="card" key={c.slug} data-testid={`orders-${c.slug}`}>
            <strong>{cropName(c, lang.value)}</strong>
            <p data-testid={`orders-${c.slug}-week`}>{t('orders.line.week', { a: crates(now.bySlug[c.slug]), b: crates(before.bySlug[c.slug]) })}</p>
            <p data-testid={`orders-${c.slug}-free`}>{t('orders.line.free', { n: crates(s?.unreadable ? undefined : s?.free), c: crates(anyFailed(crops, plantings, harvests) ? undefined : s?.cut7) })}</p>
            {s && s.noTime > 0 && <p class="muted" data-testid={`orders-${c.slug}-notime`}>{tn('ui.harvest.notime', s.noTime)}</p>}
            {s && !s.unreadable && s.held + s.unknown > 0 && <p class="muted" data-testid={`orders-${c.slug}-held`}>{t('orders.held', { n: formatCrates(s.held + s.unknown) })}</p>}
            {hint !== 'ready' && hint !== 'unknown' && <p class="msg" role="status" data-testid={`orders-${c.slug}-sow`}>{SOW_TEXT[hint]()}</p>}
          </section>
        );
      })}
      {slugs.length > 0 && <p class="muted">{t('orders.sow.note')}</p>}
      {unmapped > 0 && <p class="muted" data-testid="orders-unmapped">{t('orders.unmapped', { n: formatQty(unmapped) })}</p>}
      {orders && (
        <details class="card" data-testid="orders-map">
          <summary>{t('orders.map.toggle', { n: orders.products.length })}</summary>
          {orders.products.map((p) => (
            <label class="field" key={p.id}>{p.name}
              <select class="input" value={map[p.id] ?? ''} data-testid={`orders-map-${p.id}`} onChange={(e) => void choose(p.id, (e.target as HTMLSelectElement).value)}>
                <option value="">{t('orders.map.none')}</option>
                {CATALOG.map((c) => <option key={c.slug} value={c.slug}>{cropName(c, lang.value)}</option>)}
              </select>
            </label>
          ))}
          <SaveFailed failed={mapFailed} />
        </details>
      )}
    </section>
  );
}
