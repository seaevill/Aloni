import type { ComponentChildren } from 'preact';
import { formatDateTime, lang, t, tn } from '../i18n';
import { formatCrates, formatQty, tempNumber } from '../i18n/format';
import { athensToday } from '../plantings/planting';
import type { Row } from '../db/schema';
import { farmDay, provenance, type Day } from '../weather/strip';
import type { CutToday } from '../summary/cutlist';
import type { ReiLine } from '../summary/rei';
import { reiText } from './ReiLines';
import { cropLabel, namesOf, useLoads, type LoadRows } from './LoadsBoard';
import { openSheet } from './nav';
import { Icon } from './icons/Icon';
import './today-b.css';

// Σήμερα «B» (preview, ?today=b): the first screen in the order the council fixed: safety lines (never behind a tap), the unknown waits (at most three, then «+N»), ONE container of three number rows, two buttons, the weather numbers.
// Nothing new is computed: every number comes from the functions the old layout already uses. Orders show FACTS (ordered, in store, cut today) and never a shortfall: the netting formula is Bora's decision (council Q2).
const DASH = '—';
const NBSP = '\u00A0';
const MAX_UNKNOWN = 3;
const Chev = () => <span class="b-chev" aria-hidden="true"><Icon name="chevron" /></span>;

/** «Άνηθος, Αντίδια και 3 ακόμα»: the first two ordered crops (A–Z) as NAMES only; the labelled counts are on the loads board. */
const orderedNames = (slugs: readonly string[]): string => { const all = slugs.map(cropLabel).sort((a, b) => a.localeCompare(b, lang.value)); return all.length > 2 ? [all.slice(0, 2).join(', '), t('loads.line.more', { n: all.length - 2 })].join(' ') : all.join(', '); };

interface Props { rei: readonly ReiLine[]; ct: CutToday; loadRows: LoadRows; late: readonly Row[]; lateLine: (j: Row) => string; perParcel: ReadonlyArray<readonly Day[]>; onAdd: () => void; children?: ComponentChildren }

function LedgerRow({ num, heading, facts, testid, onClick }: { num: string; heading: string; facts?: ComponentChildren; testid: string; onClick: () => void }) {
  return (
    <button type="button" class="b-led" data-testid={testid} onClick={onClick}>
      <span class="b-num">{num}</span>
      <span class="b-text"><span class="b-t">{heading}<span class="b-chev-in" aria-hidden="true"><Icon name="chevron" /></span></span>{facts && <span class="b-m">{facts}</span>}</span>
    </button>
  );
}

export function TodayB({ rei, ct, loadRows, late, lateLine, perParcel, onAdd, children }: Props) {
  const loads = useLoads(loadRows);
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
  return (
    <>
      {rei.length > 0 && (
        <div data-testid="rei-today" aria-label={t('rei.today.aria')}>
          {rei.map((l) => <div class="b-rei" key={l.parcelId} data-testid="rei-line" data-state={l.state} data-safety="rei"><Icon name="lock" /><span>{reiText(l, t)}</span></div>)}
        </div>
      )}
      {shown.length > 0 && (
        <div class="b-unk" data-testid="b-unknown-group">
          {shown.map((l) => (
            <button type="button" class="b-unk-row" key={l.id} data-testid="b-unknown" data-safety="unknown" onClick={() => openSheet('wait', l.id)}>
              <Icon name="question" size="var(--icon-sm)" /><span>{t('ui.todb.unknown', { crop: l.crop, parcel: l.parcel })}</span><Chev />
            </button>
          ))}
          {unknown.length > shown.length && (
            <button type="button" class="b-unk-row" data-testid="b-unknown-more" aria-label={t('ui.todb.unknown.more', { n: unknown.length - shown.length })} onClick={() => openSheet('cut', 'today')}>
              <span>{moreText}</span><Chev />
            </button>
          )}
        </div>
      )}
      <div class="b-group" data-testid="b-ledger">
        <LedgerRow testid="b-orders" num={orders.num} heading={orders.heading} facts={orders.facts} onClick={() => openSheet('loads', 'all')} />
        <LedgerRow testid="b-jobs" num={String(late.length)} heading={tn('ui.todb.jobs', late.length)} facts={late[0] ? lateLine(late[0]) : undefined} onClick={() => openSheet('jobs', 'all')} />
        <LedgerRow testid="b-nowait" num={formatQty(free.length)} heading={t('ui.todb.nowait')} facts={held.length === 0 ? undefined : <><Icon name="hourglass" size="var(--icon-sm)" /><span data-testid="b-held">{heldText}</span></>} onClick={() => openSheet('cut', 'today')} />
      </div>
      <div class="b-pair">
        <button type="button" class="b-fill" data-testid="b-loads" onClick={() => openSheet('loads', 'all')}><span>{t('ui.todb.loads')}</span><Icon name="chevron" /></button>
        <button type="button" class="b-fill" data-testid="b-add" onClick={onAdd}><Icon name="plus" /><span>{t('ui.todb.add')}</span></button>
      </div>
      <button type="button" class="b-wx" data-testid="b-weather" onClick={() => openSheet('weather', 'farm')}>
        <Icon name="thermometer" />
        <span>{wx === undefined ? t('today.weather.none') : t('ui.todb.wx', { temp: wx.tmin === undefined || wx.tmax === undefined ? DASH : t('wx.temp', { min: tempNumber(wx.tmin), max: tempNumber(wx.tmax) }), wind: wx.wind === undefined ? DASH : `${formatQty(wx.wind)}${NBSP}${t('ui.weather.kmh')}`, gust: wx.gust === undefined ? DASH : formatQty(wx.gust), rain: wx.rain === undefined ? DASH : `${formatQty(wx.rain)}${NBSP}${t('ui.weather.mm')}` })}{stale && <strong data-testid="wx-stale">{staleText}</strong>}</span>
        <Chev />
      </button>
      {children}
    </>
  );
}
