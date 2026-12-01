import type { ComponentChildren } from 'preact';
import { useEffect, useState } from 'preact/hooks';
import { activeFarm, dataVersion, db } from '../db';
import { lang, t } from '../i18n';
import { formatCrates } from '../i18n/format';
import { CATALOG, cropName } from '../crops/catalog';
import { supplyByCrop } from '../orders/available';
import type { KlouvesOrders } from '../orders/klouves';
import { loadOrders } from '../orders/store';
import { cutTodayBySlug, nextDay, tomorrowBoard, type BoardRow, type TomorrowBoard } from '../orders/tomorrow';
import { athensToday } from '../plantings/planting';
import type { Row } from '../db/schema';
import { DetailSheet } from './ds';
import { openSheet } from './nav';
import { registerSheet, type SheetProps } from './sheets';
import { useRows } from './useRows';
import { Icon } from './icons/Icon';
import './TomorrowSheet';

// dv-10: «Φεύγουν σήμερα/αύριο» (loads). Σήμερα carries ONE line in the Κοπή block («Φεύγουν αύριο: λείπουν 3 ›»); the board with one card per crop is the sheet that line opens.
// Before 12:00 (Athens) the day is TODAY, from 12:00 on it is TOMORROW (ev-25). The numbers are the ones the board always had: ordered against the crates actually cut today; a planting held by a waiting period never counts as supply. Information only.
export interface LoadRows { crops: readonly Row[]; plantings: readonly Row[]; links: readonly Row[]; sprays: readonly Row[]; harvests: readonly Row[]; labels: readonly Row[] }
export type Loads = { kind: 'noimport' } | { kind: 'board'; board: TomorrowBoard; isToday: boolean; missing: number };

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

/** The loads from the Κλούβες import of THIS farm; undefined until it is read. The Athens clock moves the day (and the 12:00 switch) by itself. */
export function useLoads(rows: LoadRows, pick?: LoadsPick): Loads | undefined {
  const [data, setData] = useState<{ orders: KlouvesOrders | undefined; map: Record<string, string> } | undefined>(undefined);
  const [tick, setTick] = useState(Date.now());
  const farm = activeFarm.value;
  useEffect(() => { let live = true; void loadOrders(db, farm).then((r) => { if (live) setData(r); }); return () => { live = false; }; }, [farm, dataVersion.value]);
  useEffect(() => { const id = setInterval(() => setTick(Date.now()), 60_000); return () => clearInterval(id); }, []);
  if (!data) return undefined;
  if (!data.orders?.days) return { kind: 'noimport' };
  const now = new Date(tick);
  const { day, isToday } = pick === undefined ? loadsDay(now) : pickedDay(now, pick);
  const supply = supplyByCrop(now.toISOString(), rows.crops, rows.plantings, rows.links, rows.sprays, rows.harvests, rows.labels);
  const board = tomorrowBoard(data.orders, data.map, supply, cutTodayBySlug(athensToday(now) ?? '', rows.harvests, rows.plantings, rows.crops), day);
  const missing = board.rows.filter((r) => r.state === 'missing').reduce((a, r) => a + r.gap, Number('0'));
  return { kind: 'board', board, isToday, missing };
}

const cropLabel = (slug: string): string => { const c = CATALOG.find((x) => x.slug === slug); return c ? cropName(c, lang.value) : slug; };
const CHIP = { missing: { cls: 'badge warn', key: 'tomorrow.missing' }, covered: { cls: 'badge neutral', key: 'tomorrow.covered' }, surplus: { cls: 'badge unsigned', key: 'tomorrow.surplus' } } as const;

/** The ONE line in the Κοπή block. Without an import it says how to load one (nothing is invented); with nothing ordered it says so; otherwise a sentence: «Για αύριο λείπουν N κλούβες από τις παραγγελίες» (or «… οι παραγγελίες καλύπτονται») and opens the board. */
export function LoadsLine({ rows }: { rows: LoadRows }) {
  const loads = useLoads(rows);
  if (!loads) return null;
  if (loads.kind === 'noimport') return <p class="muted cut-empty" data-testid="tomorrow-noimport">{t('tomorrow.noimport')}</p>;
  const day = t(loads.isToday ? 'loads.day.today' : 'loads.day.tomorrow');
  const text = loads.board.rows.length === 0
    ? t(loads.isToday ? 'loads.none.today' : 'tomorrow.none')
    : loads.missing > 0 ? t(loads.missing === 1 ? 'loads.line.missing.one' : 'loads.line.missing.other', { day, n: formatCrates(loads.missing) }) : t('loads.line.ok', { day });
  const state = loads.board.rows.length === 0 ? 'none' : loads.missing > 0 ? 'missing' : 'covered';
  return (
    <button type="button" class="row loads-line" data-testid="loads-line" data-fab-yield="text" data-state={state} onClick={() => openSheet('loads', 'all')}>
      <span class="loads-text">{loads.missing > 0 && <span aria-hidden="true" class="loads-ico"><Icon name="clock" size="var(--icon-sm)" /></span>}<span>{text}</span></span>
      <span aria-hidden="true" class="chev" />
    </button>
  );
}

/** The same board without the sheet around it: a heading and the cards (the Παραγγελίες tab shows it inline, dv-11). */
const InlineFrame = ({ heading, children }: { heading: string; children?: ComponentChildren; icon?: unknown; onClose?: unknown; testid?: string }) => <section data-testid="loads-panel"><h2>{heading}</h2>{children}</section>;

/** The board of the day's loads: the sheet the Σήμερα line opens, or (inline) the first block of the Παραγγελίες tab. */
export function LoadsSheet({ close, inline = false }: Pick<SheetProps, 'close'> & { inline?: boolean }) {
  const crops = useRows('crops'); const plantings = useRows('plantings'); const links = useRows('job_plantings'); const sprays = useRows('job_spray'); const harvests = useRows('job_harvest'); const labels = useRows('label_uses');
  const ready = crops.rows && plantings.rows && links.rows && sprays.rows && harvests.rows && labels.rows;
  const rows: LoadRows = { crops: crops.rows ?? [], plantings: plantings.rows ?? [], links: links.rows ?? [], sprays: sprays.rows ?? [], harvests: harvests.rows ?? [], labels: labels.rows ?? [] };
  const [pick, setPick] = useState<LoadsPick | undefined>(undefined);   // undefined = the clock's choice (today before 12:00, tomorrow after); a tap on the day buttons fixes it
  const loads = useLoads(rows, pick);
  if (!ready || !loads) return null;
  const isToday = loads.kind === 'board' && loads.isToday;
  const noneText = t(isToday ? 'loads.none.today' : 'tomorrow.none');
  const day = loads.kind === 'board' ? loads.board.date : '';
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
        {loads.kind === 'board' && loads.board.rows.length === 0 && <p class="muted" data-testid="tomorrow-none">{noneText}</p>}
        {loads.kind === 'board' && loads.board.rows.map((r: BoardRow) => (
          <div class="card" key={r.slug} data-testid="tomorrow-row" data-state={r.state}>
            <div class="field-head"><button type="button" class="row" data-testid="tomorrow-open" onClick={() => openSheet('tomorrow', cropSheetId(r.slug))}><strong>{cropLabel(r.slug)}</strong></button><span class={CHIP[r.state].cls} data-testid="tomorrow-chip">{t(CHIP[r.state].key, { n: formatCrates(Math.abs(r.gap)) })}</span></div>
            <small data-testid="tomorrow-ordered">{t('tomorrow.line', { o: formatCrates(r.ordered), c: formatCrates(r.cut) })}</small>
            <small data-testid="tomorrow-supply">{t('tomorrow.supply', { free: r.free, held: r.held, unknown: r.unknown })}</small>
          </div>
        ))}
        {loads.kind === 'board' && loads.board.unmapped > 0 && <p class="muted" data-testid="tomorrow-unmapped">{t('tomorrow.unmapped', { n: loads.board.unmapped })}</p>}
      </section>
    </Frame>
  );
}
registerSheet('loads', LoadsSheet);
