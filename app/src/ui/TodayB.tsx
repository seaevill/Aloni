import type { ComponentChildren } from 'preact';
import { render } from 'preact';
import { useEffect, useLayoutEffect, useState } from 'preact/hooks';
import { dictionaries, ensureLang, formatDateTime, lang, t, tn, type Lang } from '../i18n';
import tbEl from '../i18n/tb.el.json';
import { formatCrates, formatQty, tempNumber } from '../i18n/format';
import { athensToday } from '../plantings/planting';
import type { Row } from '../db/schema';
import { farmDay, parseDays, provenance } from '../weather/strip';
import { cutToday } from '../summary/cutlist';
import { reiByParcel, reiToday } from '../summary/rei';
import { instantOf } from '../spray/time';
import { jobHub } from '../summary/jobs';
import { TodayRegister } from './TodayRegister';
import { nameOf } from './screens';
import { anyFailed, useRows } from './useRows';
import { useWeather } from './useWeather';
import { reiText } from './ReiLines';
import { CATALOG, cropName } from '../crops/catalog';
import { useLoads } from './LoadsBoard';
import { openSheet } from './nav';
import { quickAddOpen } from './QuickAdd';
import { Icon } from './icons/Icon';
import './today-b.css';

// Σήμερα «B» (preview, ?today=b): the first screen in the order the council fixed: safety lines (never behind a tap), the unknown waits (at most three, then «+N»), ONE container of three number rows, two buttons, the weather numbers.
// hata-103: every line that states a re-entry, an unknown wait or a held planting carries data-fab-keep (the «＋» of the old layout is hidden here, but the mark keeps the next layout honest; fab-keep-guard.spec.ts walks this page too).
// Nothing new is computed: every number comes from the functions the old layout already uses. Orders show FACTS (ordered, in store, cut today) and never a shortfall: the netting formula is Bora's decision (council Q2).
Object.assign(dictionaries.el, tbEl);
const TB: Record<Exclude<Lang, 'el' | 'hi'>, () => Promise<{ default: Record<string, string> }>> = { tr: () => import('../i18n/tb.tr.json'), en: () => import('../i18n/tb.en.json') };
/** The preview's own texts of the chosen language (Greek is merged above); the page redraws when they have arrived. */
function useTb(): void {
  const [, redraw] = useState(0);
  const l = lang.value;
  useEffect(() => { if (l === 'tr' || l === 'en') void ensureLang(l).then(() => TB[l]()).then((m) => { Object.assign(dictionaries[l], m.default); redraw((n) => n + Number('1')); }); }, [l]);
}
const cropLabel = (slug: string): string => { const c = CATALOG.find((x) => x.slug === slug); return c ? cropName(c, lang.value) : slug; };
const namesOf = (slugs: readonly string[]): string => slugs.map(cropLabel).sort((a, b) => a.localeCompare(b, lang.value)).join(', ');
const DASH = '—';
const NBSP = '\u00A0';
const MAX_UNKNOWN = 3;
const Chev = () => <span class="b-chev" aria-hidden="true"><Icon name="chevron" /></span>;

/** «Άνηθος, Αντίδια και 3 ακόμα»: the first two ordered crops (A–Z) as NAMES only; the labelled counts are on the loads board. */
const orderedNames = (slugs: readonly string[]): string => { const all = slugs.map(cropLabel).sort((a, b) => a.localeCompare(b, lang.value)); return all.length > 2 ? [all.slice(0, 2).join(', '), t('loads.line.more', { n: all.length - 2 })].join(' ') : all.join(', '); };

/** Everything is read here, so the old screen carries no extra code. The old blocks it replaces are hidden by today-b.css. */
const text = (v: unknown): string => (typeof v === 'string' ? v : '');

function LedgerRow({ num, heading, facts, testid, onClick }: { num: string; heading: string; facts?: ComponentChildren; testid: string; onClick: () => void }) {
  return (
    <button type="button" class="b-led" data-testid={testid} onClick={onClick}>
      <span class="b-num">{num}</span>
      <span class="b-text"><span class="b-t">{heading}<span class="b-chev-in" aria-hidden="true"><Icon name="chevron" /></span></span>{facts && <span class="b-m">{facts}</span>}</span>
    </button>
  );
}

export function TodayB() {
  useTb();
  const crops = useRows('crops'); const plantings = useRows('plantings'); const links = useRows('job_plantings'); const sprays = useRows('job_spray'); const harvests = useRows('job_harvest'); const labels = useRows('label_uses');
  const jobs = useRows('jobs'); const workers = useRows('workers'); const parcels = useRows('parcels'); const products = useRows('products'); const lots = useRows('stock_lots');
  const settled = [crops, plantings, links, sprays, harvests, labels, jobs, workers, parcels, products, lots].every((q) => q.rows !== null || q.failed);   // q-2z: drawn from the tables that had loaded so far, the ledger said «0 plantings free» and no re-entry line for a moment
  useLayoutEffect(() => { if (!settled) return undefined; document.documentElement.dataset.b = '1'; return () => { delete document.documentElement.dataset.b; }; }, [settled]);   // switches the hiding of the old blocks on (today-b.css) in the SAME commit that draws B's rows, never before (op-2b F2: while B waited for its reads, the old REI lines were hidden and B's were not drawn yet)
  const unreadable = anyFailed(crops, plantings, links, sprays, labels);   // hata-130: one flag for the loads, the cut lines and the re-entry lines
  const loads = useLoads({ crops: crops.rows ?? [], plantings: plantings.rows ?? [], links: links.rows ?? [], sprays: sprays.rows ?? [], harvests: harvests.rows ?? [], labels: labels.rows ?? [], unreadable });
  const now = instantOf(new Date()) ?? ''; const today = athensToday(new Date()) ?? '';
  const live = (q: { rows: readonly Row[] | null }): Row[] => (q.rows ?? []).filter((r) => !r.deleted_at);
  const rei = reiToday(live(parcels), now, today, plantings.rows ?? [], links.rows ?? [], sprays.rows ?? [], labels.rows ?? [], unreadable || parcels.failed);
  const ct = cutToday(live(parcels), live(plantings), links.rows ?? [], sprays.rows ?? [], (id) => nameOf(crops.rows?.find((c) => c.id === id) ?? {}), now, labels.rows ?? [], reiByParcel(rei), unreadable);
  const late = jobHub(jobs.rows ?? [], today).open.overdue;
  const lateLine = (j: Row): string => [...new Set((links.rows ?? []).filter((l) => l.job_id === j.id).map((l) => plantings.rows?.find((p) => p.id === l.planting_id)).filter((p): p is Row => !!p).map((p) => t('spray.planting', { crop: nameOf(crops.rows?.find((c) => c.id === p.crop_id) ?? {}), parcel: text(parcels.rows?.find((x) => x.id === p.parcel_id)?.name) })))].concat(text(workers.rows?.find((w) => w.id === j.worker_id)?.name)).filter(Boolean).join(' · ');
  const perParcel = useWeather().map((w) => parseDays(w.days));
  const onAdd = (): void => { quickAddOpen.value = true; };   // the list of the old «＋» (its button is hidden in this layout), opened through the signal that button uses
  const unknown = ct.lines.filter((l) => l.state === 'unknown');
  const shown = unknown.slice(0, MAX_UNKNOWN);
  const free = ct.lines.filter((l) => l.state === 'free' && l.rei === undefined);
  const held = ct.lines.filter((l) => l.state === 'from' || (l.state === 'free' && l.rei !== undefined));
  const ends = [...held.flatMap((l) => (l.state === 'from' ? [l.at] : l.rei?.state === 'running' ? [l.rei.until] : []))].sort();
  const heldText = held.length === 0 ? '' : ends[0] === undefined ? t('ui.todb.held', { n: held.length }) : t('ui.todb.held.first', { n: held.length, d: formatDateTime(ends[0]) });
  const day = loads?.kind === 'board' && !loads.isToday ? 'tomorrow' : 'today';
  const orders = ((): { num: string; heading: string; facts?: string } => {
    if (!loads) return { num: DASH, heading: '' };
    if (loads.kind === 'noimport') return { num: DASH, heading: t('ui.todb.orders.noimport') };
    const w = day === 'tomorrow' ? t('ui.todb.day.tomorrow') : t('ui.todb.day.today');
    const ordered = loads.rows.filter((r) => r.ordered > Number('0'));
    if (ordered.length === 0) return { num: '0', heading: t('ui.todb.orders', { day: w }) };
    // hata-67 (council Q2): the number is ALWAYS how many crop types are ordered for the day; the line under it is names only (no unlabelled counts, no crate sum across crops). The labelled per-crop facts are behind the row, on the loads board.
    const facts = [loads.noCut.length > 0 ? t('loads.nocut', { names: namesOf(loads.noCut) }) : orderedNames(ordered.map((r) => r.slug)), loads.unmarked > 0 ? t('loads.unmarked', { n: loads.unmarked }) : ''].filter((x) => x !== '').join(' · ');
    return { num: String(ordered.length), heading: t('ui.todb.orders', { day: w }), facts };
  })();
  const wx = farmDay(perParcel, athensToday(new Date()) ?? '');
  const moreText = `+${unknown.length - shown.length}`;
  const staleText = ` · ${t('wx.stale')}`;
  const stale = provenance(perParcel, Date.now())?.stale === true;
  if (!settled) return null;
  return (
    <>
      {rei.length > 0 && (
        <div data-testid="b-rei-group" aria-label={t('rei.today.aria')}>
          {rei.map((l) => <div class="b-rei" key={l.parcelId} data-testid="b-rei" data-fab-keep data-state={l.state} data-safety="rei"><Icon name="lock" /><span>{reiText(l, t)}</span></div>)}
        </div>
      )}
      {shown.length > 0 && (
        <div class="b-unk" data-testid="b-unknown-group">
          {shown.map((l) => (
            <button type="button" class="b-unk-row" key={l.id} data-testid="b-unknown" data-fab-keep data-safety="unknown" onClick={() => openSheet('wait', l.id)}>
              <Icon name="question" size="var(--icon-sm)" /><span>{t('ui.todb.unknown', { crop: l.crop, parcel: l.parcel })}</span><Chev />
            </button>
          ))}
          {unknown.length > shown.length && (
            <button type="button" class="b-unk-row" data-testid="b-unknown-more" data-fab-keep aria-label={t('ui.todb.unknown.more', { n: unknown.length - shown.length })} onClick={() => openSheet('cut', 'today')}>
              <span>{moreText}</span><Chev />
            </button>
          )}
        </div>
      )}
      <div class="b-group" data-testid="b-ledger">
        <LedgerRow testid="b-orders" num={orders.num} heading={orders.heading} facts={orders.facts} onClick={() => openSheet('loads', 'all')} />
        <LedgerRow testid="b-jobs" num={String(late.length)} heading={tn('ui.todb.jobs', late.length)} facts={late[0] ? lateLine(late[0]) : undefined} onClick={() => openSheet('jobs', 'all')} />
        <LedgerRow testid="b-nowait" num={unreadable ? t('value.unknown') : formatQty(free.length)} heading={t('ui.todb.nowait')} facts={held.length === 0 ? undefined : <><Icon name="hourglass" size="var(--icon-sm)" /><span data-testid="b-held" data-fab-keep>{heldText}</span></>} onClick={() => openSheet('cut', 'today')} />
      </div>
      <div class="b-pair">
        <button type="button" class="b-fill" data-testid="b-loads" onClick={() => openSheet('loads', 'today')}><span>{t('ui.todb.loads')}</span><Icon name="chevron" /></button>
        <button type="button" class="b-fill" data-testid="b-add" onClick={onAdd}><Icon name="plus" /><span>{t('ui.todb.add')}</span></button>
      </div>
      <button type="button" class="b-wx" data-testid="b-weather" onClick={() => openSheet('weather', 'farm')}>
        <Icon name="thermometer" />
        <span>{wx === undefined ? t('today.weather.none') : t('ui.todb.wx', { temp: wx.tmin === undefined || wx.tmax === undefined ? DASH : t('wx.temp', { min: tempNumber(wx.tmin), max: tempNumber(wx.tmax) }), wind: wx.wind === undefined ? DASH : `${formatQty(wx.wind)}${NBSP}${t('ui.weather.kmh')}`, gust: wx.gust === undefined ? DASH : formatQty(wx.gust), rain: wx.rain === undefined ? DASH : `${formatQty(wx.rain)}${NBSP}${t('ui.weather.mm')}` })}{stale && <strong data-testid="wx-stale">{staleText}</strong>}</span>
        <Chev />
      </button>
      <TodayRegister data={{ sprays: sprays.rows ?? [], links: links.rows ?? [], plantings: plantings.rows ?? [], parcels: parcels.rows ?? [], crops: crops.rows ?? [], products: products.rows ?? [], workers: workers.rows ?? [], lots: lots.rows ?? [] }} />
    </>
  );
}

/** ?today=b: this layout is drawn in a node of its own that sits before the old weather block of Σήμερα (the old blocks stay in the page, untouched, and are hidden by today-b.css). The node follows Σήμερα when it is drawn again. */
function start(): void {
  const parked = new DocumentFragment();
  render(<div class="b-host"><TodayB /></div>, parked as unknown as Element);   // preact makes the node; it is moved into the page by place()
  const host = parked.firstChild;
  const place = (): void => {
    const cond = document.querySelector('.today > .cond');
    if (host === null) return;
    if (cond === null) { host.parentNode?.removeChild(host); return; }
    if (host.nextSibling !== cond) cond.parentNode?.insertBefore(host, cond);
  };
  new MutationObserver(place).observe(document.body, { childList: true, subtree: true });
  place();
}
if (location.search.includes('today=b')) start();
