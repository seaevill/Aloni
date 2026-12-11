import type { ComponentChildren } from 'preact';
import { useEffect, useState } from 'preact/hooks';
import { activeFarm, dataVersion, db } from '../db';
import { lang, t } from '../i18n';
import { formatCrates } from '../i18n/format';
import { CATALOG, cropName } from '../crops/catalog';
import { supplyByCrop } from '../orders/available';
import type { KlouvesOrders } from '../orders/klouves';
import { loadOrders } from '../orders/store';
import { dispatchDay } from '../orders/dispatch';
import { loadFacts, noCutSlugs, unmarkedLoads, type CropFacts } from '../orders/gap';
import { cutTodayBySlug, nextDay, tomorrowBoard } from '../orders/tomorrow';
import { athensToday } from '../plantings/planting';
import { loadDestinations } from '../stock/destination';
import { loadOuts, outBySlug, type OutRecord } from '../stock/store-out';
import { storeStock } from '../stock/store-stock';
import type { Row } from '../db/schema';
import { DetailSheet } from './ds';
import { openSheet } from './nav';
import { registerSheet, type SheetProps } from './sheets';
import { anyFailed, useReader, useRows, type Rows } from './useRows';
import { Icon } from './icons/Icon';
import { retry } from './screens';
import { ErrorState } from './states';
import { FactsLine } from './LoadFacts';
import './TomorrowSheet';

// dv-10: «Φεύγουν σήμερα/αύριο» (loads). Σήμερα carries ONE line in the Κοπή block (the first crops with their ordered counts); the board with one card per crop is the sheet that line opens.
// Before 12:00 (Athens) the day is TODAY, from 12:00 on it is TOMORROW (ev-25). hata-67: every number comes from `orders/gap.ts` (ordered · in store · cut today); a planting held by a waiting period never counts as supply. Information only.
export interface LoadRows { crops: readonly Row[]; plantings: readonly Row[]; links: readonly Row[]; sprays: readonly Row[]; harvests: readonly Row[]; labels: readonly Row[]; /** hata-129: a table behind the waiting periods could not be read: every crop's supply is unknown, never counted */ unreadable?: boolean }
/** One crop of the board: the facts (gap.ts) plus the planting counts the board has always shown (held and unknown ones never count as supply). */
const NO_SUPPLY: { free: number; held: number; unknown: number; unreadable?: true } = { free: Number('0'), held: Number('0'), unknown: Number('0') };
export interface BoardRow extends CropFacts { free: number; held: number; unknown: number; unreadable?: true | undefined }
export type Loads = { kind: 'noimport' } | { kind: 'board'; date: string; isToday: boolean; rows: BoardRow[]; unmapped: number; /** crops ordered whose plantings are ALL held or unknown (slugs) */ noCut: string[]; /** loads of today without a «Φορτώθηκε»; 0 for any other day */ unmarked: number };

/** True before 12:00 in Athens (the two-digit hour is compared as text: «09» < «12»). */
export const athensMorning = (d: Date): boolean => new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Athens', hour: '2-digit', hourCycle: 'h23' }).format(d) < '12';
/** The day the loads are for: today before 12:00 in Athens, tomorrow from 12:00 on. */
export function loadsDay(now: Date): { day: string; isToday: boolean } {
  const today = athensToday(now) ?? '';
  const isToday = athensMorning(now);
  return { day: isToday ? today : nextDay(today), isToday };
}

/** hata-66: the day the user chose on the board (Σήμερα / Αύριο). It wins over the clock: after 12:00 today's loads must still be reachable and markable. */
export type LoadsPick = 'today' | 'tomorrow';
const pickedDay = (now: Date, pick: LoadsPick): { day: string; isToday: boolean } => { const today = athensToday(now) ?? ''; return pick === 'today' ? { day: today, isToday: true } : { day: nextDay(today), isToday: false }; };

/** `failed` names the reads the phone refused (hata-150): each is read on its own, so a refused one never takes the others with it (the dispatch and the store rows still draw, as before the three blocks shared one read); the board needs all three and draws nothing without them. */
export type LoadsData = { orders: KlouvesOrders | undefined; map: Record<string, string>; dest: Awaited<ReturnType<typeof loadDestinations>>; outs: Record<string, OutRecord>; failed: { orders: boolean; dest: boolean; outs: boolean } };
const attempt = async <T,>(read: () => Promise<T>, fallback: T): Promise<{ v: T; failed: boolean }> => { try { return { v: await read(), failed: false }; } catch { return { v: fallback, failed: true }; } };
/** hata-110: the last read, per farm. Σήμερα shows its loads line again after every save (the form replaces the whole screen); a line that started empty and appeared 0.2 s later pushed everything below it down by its height. The screen now starts from the last read and the re-read replaces it in place. */
let lastLoads: { farm: string; ver: number; data: LoadsData } | undefined;
/** The orders import, the destinations and the store outs of this farm; undefined only until the very first read. Re-read when the data changes; Σήμερα keeps one mounted (`useLoadsData()`) so the form's save can wait for it. */
export function useLoadsData(): LoadsData | undefined {
  const farm = activeFarm.value; const ver = dataVersion.value;
  const reader = useReader();
  // hata-112 (safety rule 4): the state remembers WHICH farm its data is from. `useState(initial)` only reads its initial value on the first mount, and Σήμερα keeps this hook mounted while the farm changes (Demo <-> the real farm), so a bare
  // `data` would be drawn for the new farm for one frame. Data of another farm is never returned: the render falls back to this farm's own last read, or to «not read yet» (the empty/loading state).
  const [held, setHeld] = useState<{ farm: string; data: LoadsData } | undefined>(lastLoads?.farm === farm ? { farm, data: lastLoads.data } : undefined);
  useEffect(() => {
    if (lastLoads?.farm === farm && lastLoads.ver === ver) { reader.ver = Math.max(reader.ver, ver); setHeld({ farm, data: lastLoads.data }); return undefined; }
    let live = true;
    void (async () => { const r = await attempt(() => loadOrders(db, farm), { orders: undefined, map: {} }); const dest = await attempt(() => loadDestinations(db, farm), {}); const outs = await attempt(() => loadOuts(db, farm), {}); const failed = { orders: r.failed, dest: dest.failed, outs: outs.failed }; const next: LoadsData = { ...r.v, dest: dest.v, outs: outs.v, failed }; if (!(failed.orders || failed.dest || failed.outs) && (lastLoads === undefined || lastLoads.farm !== farm || lastLoads.ver <= ver)) lastLoads = { farm, ver, data: next }; reader.ver = Math.max(reader.ver, ver); if (live) setHeld({ farm, data: next }); })();
    return () => { live = false; };
  }, [farm, ver]);
  if (held?.farm === farm) return held.data;
  return lastLoads?.farm === farm ? lastLoads.data : undefined;
}

/** The loads from the Κλούβες import of THIS farm; undefined until it is read. The Athens clock moves the day (and the 12:00 switch) by itself. */
export function useLoads(rows: LoadRows, pick?: LoadsPick): Loads | undefined {
  return useLoadsOf(useLoadsData(), rows, pick);
}
/** The same, from a read the caller already holds (hata-150: Παραγγελίες reads once and gives it to the board and to the dispatch). */
function useLoadsOf(data: LoadsData | undefined, rows: LoadRows, pick?: LoadsPick): Loads | undefined {
  const [tick, setTick] = useState(Date.now());
  useEffect(() => { const id = setInterval(() => setTick(Date.now()), 60_000); return () => clearInterval(id); }, []);
  if (!data || data.failed.orders || data.failed.dest || data.failed.outs) return undefined;      // a refused read draws no board (as before), never a board from the rest
  if (!data.orders?.days) return { kind: 'noimport' };
  const now = new Date(tick);
  const { day, isToday } = pick === undefined ? loadsDay(now) : pickedDay(now, pick);
  const supply = supplyByCrop(now.toISOString(), rows.crops, rows.plantings, rows.links, rows.sprays, rows.harvests, rows.labels, rows.unreadable === true);
  const board = tomorrowBoard(data.orders, data.map, day);
  const today = athensToday(now) ?? '';
  const store = storeStock(today, rows.harvests, rows.plantings, rows.crops, data.dest, outBySlug(data.outs));
  const facts = board.hasOrders ? loadFacts({ ordered: board.ordered, cutToday: cutTodayBySlug(today, rows.harvests, rows.plantings, rows.crops), store, supply }) : [];
  const boardRows = facts.map((f): BoardRow => { const sp = supply[f.slug] ?? NO_SUPPLY; return { ...f, free: sp.free, held: sp.held, unknown: sp.unknown, unreadable: sp.unreadable }; });
  return { kind: 'board', date: board.date, isToday, rows: boardRows, unmapped: board.unmapped, noCut: noCutSlugs(facts), unmarked: unmarkedLoads(isToday ? dispatchDay(data.orders, data.map, day) : [], day, data.outs) };
}

const cropLabel = (slug: string): string => { const c = CATALOG.find((x) => x.slug === slug); return c ? cropName(c, lang.value) : slug; };
/** The crops of the day in the order a farmer reads them (A–Z by the name on screen). */
const byName = <T extends { slug: string }>(xs: readonly T[]): T[] => [...xs].sort((a, b) => cropLabel(a.slug).localeCompare(cropLabel(b.slug), lang.value));
/** «Άνηθος 1½ · Αντίδια 2 · και 3 ακόμα»: the first two ordered crops, each with ITS OWN ordered count (never a sum across crops, hata-67). It is only ever shown inside the labelled sentence «Για αύριο παραγγέλθηκαν: …». */
function orderedList(rows: readonly BoardRow[]): string {
  const named = byName(rows.filter((r) => r.ordered > Number('0')));
  const more = named.length > LINE_CROPS ? [t('loads.line.more', { n: named.length - LINE_CROPS })] : [];
  return [...named.slice(0, LINE_CROPS).map((r) => [cropLabel(r.slug), formatCrates(r.ordered)].join(' ')), ...more].join(' · ');
}
const LINE_CROPS = 2;
/** «Αντίδια, Ρόκα»: crop names, A–Z. */
const namesOf = (slugs: readonly string[]): string => slugs.map((slug) => cropLabel(slug)).sort((a, b) => a.localeCompare(b, lang.value)).join(', ');

/** The ONE line in the Κοπή block. Without an import it says how to load one (nothing is invented); with nothing ordered it says so; otherwise it NAMES the crops with their ordered counts («Για αύριο παραγγέλθηκαν: Άνηθος 1½ · Αντίδια 2 · και 3 ακόμα») and opens the board. No shortfall, no total (hata-67). */
export function LoadsLine({ rows }: { rows: LoadRows }) {
  const loads = useLoads(rows);
  if (!loads) return null;
  if (loads.kind === 'noimport') return <p class="muted cut-empty" data-testid="tomorrow-noimport">{t('tomorrow.noimport')}</p>;
  const list = orderedList(loads.rows);
  // hata-147: «no orders» is only said when the day has NO order at all. A product without a crop link is an order the line cannot name: it is said as «not counted», never as «none» (and in a mix, after the named crops).
  const unmappedOnly = list === '' && loads.unmapped > 0;
  const text = unmappedOnly ? t('orders.unmapped', { n: loads.unmapped }) : list === '' ? t(loads.isToday ? 'loads.none.today' : 'tomorrow.none') : t(loads.isToday ? 'loads.line.today' : 'loads.line.tomorrow', { list });
  return (
    <button type="button" class="row loads-line" data-testid="loads-line" data-fab-yield="text" data-state={unmappedOnly ? 'unmapped' : list === '' ? 'none' : 'ordered'} onClick={() => openSheet('loads', 'all')}>
      <span class="loads-text">{loads.noCut.length > 0 && <span aria-hidden="true" class="loads-ico" data-fab-keep><Icon name="clock" size="var(--icon-sm)" /></span>}<span>{text}{list !== '' && loads.unmapped > 0 && <small class="muted loads-unmapped" data-testid="loads-unmapped">{t('tomorrow.unmapped', { n: loads.unmapped })}</small>}</span></span>
      <span aria-hidden="true" class="chev" />
    </button>
  );
}

/** The same board without the sheet around it: a heading and the cards (the Παραγγελίες tab shows it inline, dv-11). */
const InlineFrame = ({ heading, children }: { heading: string; children?: ComponentChildren; icon?: unknown; onClose?: unknown; testid?: string }) => <section data-testid="loads-panel"><h2>{heading}</h2>{children}</section>;

/** The board of the day's loads: the sheet the Σήμερα line opens, or (inline) the first block of the Παραγγελίες tab. */
export function LoadsSheet(props: Pick<SheetProps, 'close'> & { id?: string; inline?: boolean }) {
  const src = useLoadRows();
  return <LoadsView {...props} data={useLoadsData()} src={src} />;
}
/** The six tables the board (and the dispatch under it) read. Παραγγελίες reads them ONCE and gives them to every block, so the blocks are drawn in the same commit (hata-150). */
export type LoadRowsIn = { crops: Rows; plantings: Rows; links: Rows; sprays: Rows; harvests: Rows; labels: Rows };
export function useLoadRows(): LoadRowsIn {
  return { crops: useRows('crops'), plantings: useRows('plantings'), links: useRows('job_plantings'), sprays: useRows('job_spray'), harvests: useRows('job_harvest'), labels: useRows('label_uses') };
}
/** True once every table has answered (a refused read is an answer): hata-129 / hata-137, the board's own condition. */
export const loadRowsReady = ({ crops, plantings, links, sprays, harvests, labels }: LoadRowsIn): boolean => Boolean((anyFailed(crops, plantings, links, sprays, labels) || (crops.rows && plantings.rows && links.rows && sprays.rows && labels.rows)) && (harvests.rows || harvests.failed));
export function LoadsView({ close, id, inline = false, data, src }: Pick<SheetProps, 'close'> & { id?: string; inline?: boolean; data: LoadsData | undefined; src: LoadRowsIn }) {
  const { crops, plantings, links, sprays, harvests, labels } = src;
  const unreadable = anyFailed(crops, plantings, links, sprays, labels);      // hata-129: a failed read is an answer («unknown»), not a reason to draw nothing
  const ready = loadRowsReady(src);   // hata-137: job_harvest that could not be read is an answer too (the error band below), not a sheet that draws nothing
  const rows: LoadRows = { crops: crops.rows ?? [], plantings: plantings.rows ?? [], links: links.rows ?? [], sprays: sprays.rows ?? [], harvests: harvests.rows ?? [], labels: labels.rows ?? [], unreadable };
  const [pick, setPick] = useState<LoadsPick | undefined>(id === 'today' ? 'today' : undefined);   // undefined = the clock's choice (today before 12:00, tomorrow after); a tap on the day buttons fixes it; the sheet id «today» (the «Φόρτωση σήμερα» button of the B preview) opens today's board whatever the hour
  const loads = useLoadsOf(data, rows, pick);
  if (!ready || !loads) return null;
  if (harvests.failed) {   // hata-137: the cut and store numbers come from job_harvest: unread, they are not drawn as «0»; the error band says so
    const today = pick === undefined ? loadsDay(new Date()).isToday : pick === 'today';
    const Box = inline ? (InlineFrame as unknown as typeof DetailSheet) : DetailSheet;
    return <Box heading={t(today ? 'loads.title.today' : 'tomorrow.title')} icon={<Icon name="crate" />} onClose={close} testid="sheet-loads"><ErrorState onRetry={retry} /></Box>;
  }
  const isToday = loads.kind === 'board' && loads.isToday;
  const noneText = t(isToday ? 'loads.none.today' : 'tomorrow.none');
  const day = loads.kind === 'board' ? loads.date : '';
  const cropSheetId = (slug: string): string => [slug, day].join('|');   // a crop opened from the board names the day the board shows (hata-66), never the clock's
  const Frame = inline ? (InlineFrame as unknown as typeof DetailSheet) : DetailSheet;
  return (
    <Frame heading={t(isToday ? 'loads.title.today' : 'tomorrow.title')} icon={<Icon name="crate" />} onClose={close} testid="sheet-loads">
      <section data-testid="tomorrow">
        {loads.kind === 'noimport' && <p class="muted" data-testid="tomorrow-noimport-sheet">{t('tomorrow.noimport')}</p>}
        {loads.kind === 'board' && (
          <div class="seg two" data-testid="loads-days">
            <button type="button" aria-pressed={isToday} data-testid="loads-day-today" onClick={() => setPick('today')}>{t('dispatch.today')}</button>
            <button type="button" aria-pressed={!isToday} data-testid="loads-day-tomorrow" onClick={() => setPick('tomorrow')}>{t('dispatch.tomorrow')}</button>
          </div>
        )}
        {loads.kind === 'board' && loads.rows.length === 0 && <p class="muted" data-testid="tomorrow-none">{noneText}</p>}
        {loads.kind === 'board' && loads.noCut.length > 0 && <p data-testid="loads-nocut">{t('loads.nocut', { names: namesOf(loads.noCut) })}</p>}
        {loads.kind === 'board' && loads.unmarked > 0 && <p data-testid="loads-unmarked">{t('loads.unmarked', { n: loads.unmarked })}</p>}
        {loads.kind === 'board' && byName(loads.rows).map((r: BoardRow) => (
          <div class="card" key={r.slug} data-testid="tomorrow-row">
            <div class="field-head"><button type="button" class="row" data-testid="tomorrow-open" onClick={() => openSheet('tomorrow', cropSheetId(r.slug))}><strong>{cropLabel(r.slug)}</strong></button></div>
            <FactsLine facts={r} />
            <small data-testid="tomorrow-supply">{r.unreadable ? t('tomorrow.supply', { free: t('value.unknown'), held: t('value.unknown'), unknown: t('value.unknown') }) : t('tomorrow.supply', { free: r.free, held: r.held, unknown: r.unknown })}</small>
          </div>
        ))}
        {loads.kind === 'board' && loads.unmapped > 0 && <p class="muted" data-testid="tomorrow-unmapped">{t('tomorrow.unmapped', { n: loads.unmapped })}</p>}
      </section>
    </Frame>
  );
}
registerSheet('loads', LoadsSheet);
