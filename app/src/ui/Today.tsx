import { isIos } from '../backup/warnings';
import './InstallSheet';
import { ListRow } from './ds/Surfaces';
import { Bell } from './Bell';
import type { ComponentChildren } from 'preact';
import { useEffect, useState } from 'preact/hooks';
import { useBack } from './backstack';
import { APP_NAME_EL } from '../config';
import { activeFarm, dataVersion, db, loadDemo, realFarmId, farmLabel } from '../db';
import { daysLate, jobHub } from '../summary/jobs';
import { openParcelForm, openSheet, tab } from './nav';
import { formatDate, formatDateTime, lang, t, tn } from '../i18n';
import { formatArea, formatCrates, formatQty, tempNumber } from '../i18n/format';
import { athensToday } from '../plantings/planting';
import { cutFromParcel } from '../spray/harvest';
import { athensDayOfInstant, instantOf } from '../spray/time';
import { HarvestForm } from './HarvestForm';
import { History } from './History';
import { JobForm } from './JobForm';
import { ObservationForm } from './ObservationForm';
import { QuickAdd } from './QuickAdd';
import { SprayForm } from './SprayForm';
import { EmptyState, ErrorState, SavedWhere } from './states';
import { nameOf, retry } from './screens';
import { useRows, type Rows } from './useRows';
import { dayOf, farmDay, parseDays, provenance, type Day } from '../weather/strip';
import { cratesLogged, cratesPerDay, doneRecords, lastHarvestOf } from '../summary/today';
import { TodayDone, usePhoneDestinations } from './TodayDone';
import { TodayRegister } from './TodayRegister';
import './TomorrowSheet';
import { AppBar, BigNum, StatTile } from './ds';
import { Icon } from './icons/Icon';
import { reiToday } from '../summary/rei';
import { reiText as reiTextOf } from './ReiLines';
import { cutToday, type CutLine, type CutToday } from '../summary/cutlist';
import { loadOrders } from '../orders/store';
import { supplyByCrop } from '../orders/available';
import { cutTodayBySlug, nextDay, tomorrowBoard, type BoardRow } from '../orders/tomorrow';
import { CATALOG, cropName } from '../crops/catalog';
import type { KlouvesOrders } from '../orders/klouves';
import { useWeather } from './useWeather';
import { openCropSheet } from './TodaySheets';
import './WaitSheet';
import './WeatherSheet';
import './JobsSheet';
import { WaitRing } from './ds/WaitRing';
import { plantingWait, runningSince, waitRing } from '../summary/wait';
import { kindTitle } from './jobkind';
import type { Row } from '../db/schema';

// Σήμερα (Design 2): the date and the farm, ONE big card for the most urgent thing, the weather strip (empty until the data exists), a card per field with its cut counter,
// today's jobs and «+ Ανάθεση εργασίας». The records of the past live on their own screen («Ιστορικό»). Nothing here decides anything: the numbers come from the same functions as before.

/** Symbols that mean the same in every language (a word always sits next to them: colour is never the only signal). */
const MARK = { blocked: 'lock', wait: 'clock', info: 'info' } as const;      // drawn icons by tone (a text glyph such as × looked like a close button)
const CARD_GROUPS = [['overdue', 'jobs.group.overdue'], ['today', 'jobs.group.today']] as const;   // dv-9: tomorrow and later are no cards on Σήμερα, they are one row (upcomingLine) to the jobs sheet
const text = (v: unknown): string => (typeof v === 'string' ? v : '');
const SP = ' ';
const BADGE = { unknown: { cls: 'badge blocked', mark: MARK.blocked }, from: { cls: 'badge unsigned', mark: MARK.wait }, free: { cls: 'badge neutral', mark: MARK.info } } as const;
const DASH = '\u2014';
const DAY_MS = 86_400_000;
/** «Πέμ 19»: weekday and day number only (the five days sit side by side on a phone). */
/** dt-8 (32): a part of the task counts that says 0 is left out (same wording, same order as «tasks.counts»). */
const tasksLine = (c: { overdue: number; today: number; upcoming: number; doneToday: number }): string => t('tasks.counts', { o: c.overdue, t: c.today, u: c.upcoming, d: c.doneToday }).split(' · ').filter((part) => !/^0\s/.test(part)).join(' · ');
/** dv-9: «Αύριο 2 · Αργότερα 2», the one row that stands for the jobs of tomorrow and later (a part that says 0 is left out, dt-8 32). With nothing upcoming the row only names the sheet it opens. */
const upcomingLine = (tomorrow: number, later: number): string => {
  const parts = [tomorrow > 0 ? `${t('jobs.group.tomorrow')} ${tomorrow}` : '', later > 0 ? `${t('jobs.group.later')} ${later}` : ''].filter((x) => x !== '');
  return parts.length === 0 ? t('tasks.title') : parts.join(' · ');
};
const dayLabel = (iso: string): string => formatDate(iso).split('\u00A0').slice(0, 2).join('\u00A0');

interface FieldCard { weather: string; p: Row; state: 'free' | 'from' | 'unknown'; at: string; late: boolean; source: string; crops: string }

/** «Weather now» (prototype layout): four tiles for today from the stored weather of every parcel, then the five-day strip. A tile without data shows «—»; nothing is invented. */
const issuedText = (iso: string | undefined): string => (iso === undefined ? t('value.unknown') : formatDateTime(iso));
const sourceLine = (p: { names: string[]; issued: string | undefined }): string => t('wx.source', { name: p.names.join(', '), when: issuedText(p.issued) });

function WeatherStrip({ perParcel }: { perParcel: ReadonlyArray<readonly Day[]> }) {
  const today = athensToday(new Date()) ?? '1970-01-01';
  const base = Date.parse(`${today}T12:00:00Z`);
  const dates = [0, 1, 2, 3, 4].map((i) => new Date(base + i * DAY_MS).toISOString().slice(0, 10));
  const days = dates.map((d) => farmDay(perParcel, d));
  const now = days[0];
  const src = provenance(perParcel, Date.now());
  const any = days.some((d) => d !== undefined);
  const val = (n: number | undefined, key: 'wx.kmh'): string => (n === undefined ? DASH : t(key, { v: formatQty(n) }));
  const nowTemp = now && now.tmax !== undefined && now.tmin !== undefined ? t('wx.temp', { min: tempNumber(now.tmin), max: tempNumber(now.tmax) }) : DASH;
  const nowRest = ['', val(now?.wind, 'wx.kmh'), now?.gust !== undefined ? t('wx.gust', { kmh: formatQty(now.gust) }) : '', now?.rain === undefined ? DASH : t('wx.rain', { mm: formatQty(now.rain) })].filter((x, k) => k === 0 || x !== '').join(' \u00b7 ');   // low-high, wind, gust, rain: ONE line (the humidity is in the weather sheet)
  return (
    <div class="wx-card" data-testid="weather-strip" role="button" tabIndex={0} onClick={() => openSheet('weather', 'farm')} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openSheet('weather', 'farm'); } }}>
      {!any && <p class="wx-none" data-testid="wx-none">{t('today.weather.setup')}</p>}
      {any && <p class="wx-now" data-testid="wx-now-line"><span><strong data-testid="wx-now-temp">{nowTemp}</strong><strong>{nowRest}</strong></span></p>}
      {any && <div class="wx-row">
        {dates.map((date, i) => {
          const d = days[i];
          return (
            <div class={i === 0 ? 'd today' : 'd'} key={date} data-testid="wx-day">
              <span class="dn">{dayLabel(date)}</span>
              <span class="t" data-testid="wx-temp">{dayTemp(d)}</span>
              <span class="r" data-testid="wx-rain">{d && d.rain !== undefined ? (d.rain === 0 ? '' : t('wx.rain', { mm: formatQty(d.rain) })) : DASH}</span>
            </div>
          );
        })}
      </div>}
      {any && src && (
        <p class="wx-source" data-testid="wx-source">{sourceLine(src)}{src.stale && <strong data-testid="wx-stale"> {t('wx.stale')}</strong>}</p>
      )}
    </div>
  );
}

/** The temperature of one day in the 5-day strip: «0,5–15» then «\u00a0°C» in its own span. The text stays «0,5–15\u00a0°C» (dt-3), but a narrow cell can drop the unit under the numbers instead of running into its neighbour (hata-30). */
function dayTemp(d: Day | undefined): ComponentChildren {
  if (!d || d.tmin === undefined || d.tmax === undefined) return DASH;
  const whole = t('wx.temp', { min: tempNumber(d.tmin), max: tempNumber(d.tmax) });
  const cut = whole.lastIndexOf('\u00a0');
  if (cut < 0) return whole;
  return <><span class="tr">{whole.slice(0, cut)}</span><span class="tu">{whole.slice(cut)}</span></>;
}

/** One line for a field card: today's weather of THAT parcel (information only). Nothing when there is no data. */
function fieldWeather(days: readonly Day[], today: string): string {
  const d = dayOf(days, today);
  if (!d || d.tmin === undefined || d.tmax === undefined) return '';
  const rain = d.rain !== undefined ? t('wx.rain', { mm: formatQty(d.rain) }) : '';
  const gust = d.gust !== undefined ? t('wx.gust', { kmh: formatQty(d.gust) }) : '';
  return [t('wx.temp', { min: tempNumber(d.tmin), max: tempNumber(d.tmax) }), rain, gust].filter((x) => x !== '').join(' · ');
}

/** First start: three short steps, in the order the farmer will do them. */
const WELCOME = [['welcome.1', 'welcome.1.body'], ['welcome.2', 'welcome.2.body'], ['welcome.3', 'welcome.3.body']] as const;
function Welcome() {
  return (
    <ol class="welcome card" data-testid="welcome">
      {WELCOME.map(([title, body], i) => <li key={title}><span class="step" aria-hidden="true">{i + 1}</span><div><strong>{t(title)}</strong><small>{t(body)}</small></div></li>)}
    </ol>
  );
}

const LINE = {
  free: { cls: 'badge calm', key: 'cut.line.free' },
  from: { cls: 'badge blocked', key: 'cut.line.from' },
  unknown: { cls: 'badge unsigned', key: 'cut.line.unknown' },
} as const;
const sourceText = (src: CutLine['source']): string => t(src === 'manual' ? 'cut.source.manual' : 'cut.source.label');
const lineText = (l: CutLine): string => (l.state === 'from' ? t(LINE.from.key, { d: formatDateTime(l.at) }) : t(LINE[l.state].key));

/** «Κοπή σήμερα»: one line per growing planting (green free, red waiting until a date, amber waiting period missing); a parcel with nothing growing says so. */
type Rings = ReadonlyMap<string, { daysLeft: number; percent: number } | undefined>;
function CutRow({ l, rings, harvests }: { l: CutToday['lines'][number]; rings: Rings; harvests: readonly Row[] }) {
  const ring = rings.get(l.id);
  const explain = l.state !== 'free';     // a waiting or unknown planting opens the sheet that explains the wait; a free one opens its crop
  const last = l.state === 'free' ? lastHarvestOf(l.id, harvests) : undefined;   // dv-8: the free row says when this planting was last cut and how many crates (only from the logged harvests)
  const lastLine = last === undefined ? '' : [t('cut.last', { d: formatDate(athensDayOfInstant(last.at)) }), last.crates === undefined ? '' : tn('harvest.count', last.crates)].filter((x) => x !== '').join(' · ');
  const badge = <span class={LINE[l.state].cls} data-testid="cut-line">{lineText(l)}</span>;
  return (
    <button type="button" class="card cutline" data-testid="cut" data-state={l.state} onClick={() => (explain ? openSheet('wait', l.id) : openCropSheet(l.cropId))}>
      <div class="field-head"><strong>{l.crop}</strong><span class="muted">{l.parcel}</span>{ring && <WaitRing daysLeft={ring.daysLeft} percent={ring.percent} />}{!explain && badge}</div>
      {lastLine !== '' && <small data-testid="cut-last">{lastLine}</small>}
      {explain && badge}
      {l.state === 'from' && l.source === 'manual' && <small data-testid="cut-source-manual">{sourceText(l.source)}</small>}
      {l.late && <span class="badge warn" data-testid="cut-late">{t('cut.late')}</span>}
    </button>
  );
}

/** Σήμερα → «Κοπή»: the rows that need attention (waiting period running, unknown) come FIRST and are never folded; many «free to cut» rows fold into one line that opens on a tap. Presentation only: same rows, same states. */
/** The crates LOGGED in 7 days with a small line of the logged days (it moves to Παραγγελίες in dv-11). Nothing here is estimated. The «για κοπή» number is the header of the Κοπή block since dv-8. */
function TodayNumbers({ harvests }: { harvests: readonly Row[] }) {
  const nowIso = new Date().toISOString();
  const logged = cratesLogged(harvests, nowIso, 7);
  return (
    <section class="today-numbers" data-testid="today-numbers">
      <button type="button" class="today-num" data-testid="today-cut7-big" onClick={() => openSheet('crates', '7')}>
        <StatTile caption={t('ui.today.cut7')} value={logged === undefined ? undefined : formatQty(logged)} bars={cratesPerDay(harvests, nowIso, 7)} barsCaption={t('ui.today.loggedOnly')} />
      </button>
    </section>
  );
}

/** The Κοπή block (dv-8, hata-18): the header carries the big «Για κοπή σήμερα» number (it opens the cut sheet); the free plantings come first and open; the waiting and the unknown ones sit behind ONE count row (open by itself when nothing is free) and keep their lock and text; fields without a planting are one muted line. Same rows, same states: presentation only. */
function CutTodaySection({ ct, rings, harvests }: { ct: CutToday; rings: Rings; harvests: readonly Row[] }) {
  const attention = ct.lines.filter((l) => l.state !== 'free');
  const free = ct.lines.filter((l) => l.state === 'free');
  const emptyLine = `${ct.noPlanting.map((p) => text(p.name)).join(' · ')}: ${t('cut.none')}`;
  return (
    <section data-testid="cut-today" aria-label={t('cut.today')}>
      <div class="cut-head" data-testid="cut-head" data-fab-yield>
        <h2>{t('ui.today.forCut')}</h2>
        <button type="button" class="cut-count" data-testid="num-cut" onClick={() => openSheet('cut', 'today')}><strong>{formatQty(free.length)}</strong><span>{tn('ui.today.plantings', free.length)}</span><span aria-hidden="true" class="chev" /></button>
      </div>
      {free.map((l) => <CutRow key={l.id} l={l} rings={rings} harvests={harvests} />)}
      {attention.length > 0 && (
        <details class="fold cut-held" data-testid="cut-held-group" open={free.length === 0}>
          <summary data-testid="today-held"><span class={attention.some((l) => l.state === 'from') ? 'badge blocked' : 'badge unsigned'}>{t('ui.today.holdUnknown', { n: formatQty(attention.length) })}</span><span aria-hidden="true" class="chev" /></summary>
          {attention.some((l) => l.state === 'from' && l.source !== 'manual') && <small class="muted" data-testid="cut-source">{sourceText('label')}</small>}
          {attention.map((l) => <CutRow key={l.id} l={l} rings={rings} harvests={harvests} />)}
        </details>
      )}
      {ct.noPlanting.length > 0 && <p class="muted cut-empty" data-testid="cut-empty">{emptyLine}</p>}
    </section>
  );
}

const cropLabel = (slug: string): string => { const c = CATALOG.find((x) => x.slug === slug); return c ? cropName(c, lang.value) : slug; };
const CHIP = { missing: { cls: 'badge warn', key: 'tomorrow.missing' }, covered: { cls: 'badge neutral', key: 'tomorrow.covered' }, surplus: { cls: 'badge unsigned', key: 'tomorrow.surplus' } } as const;

/** «Αύριο φεύγουν»: tomorrow's orders (crop × crates, from the Κλούβες import of THIS farm) against the crates actually cut today, with ONE status chip per crop. A planting held by a waiting period never counts as supply. Information only. */
function TomorrowSection({ rows }: { rows: { crops: readonly Row[]; plantings: readonly Row[]; links: readonly Row[]; sprays: readonly Row[]; harvests: readonly Row[]; labels: readonly Row[] } }) {
  const [data, setData] = useState<{ orders: KlouvesOrders | undefined; map: Record<string, string> } | undefined>(undefined);
  const [tick, setTick] = useState(Date.now());
  const farm = activeFarm.value;
  useEffect(() => { let live = true; void loadOrders(db, farm).then((r) => { if (live) setData(r); }); return () => { live = false; }; }, [farm, dataVersion.value]);
  useEffect(() => { const id = setInterval(() => setTick(Date.now()), 60_000); return () => clearInterval(id); }, []);   // the Athens midnight moves «tomorrow» on by itself
  if (!data) return null;
  const today = athensToday(new Date(tick)) ?? '';
  if (!data.orders?.days) return <section data-testid="tomorrow"><h2>{t('tomorrow.title')}</h2><p class="muted" data-testid="tomorrow-noimport">{t('tomorrow.noimport')}</p></section>;
  const supply = supplyByCrop(new Date(tick).toISOString(), rows.crops, rows.plantings, rows.links, rows.sprays, rows.harvests, rows.labels);
  const board = tomorrowBoard(data.orders, data.map, supply, cutTodayBySlug(today, rows.harvests, rows.plantings, rows.crops), nextDay(today));
  return (
    <section data-testid="tomorrow">
      <h2>{t('tomorrow.title')}</h2>
      {board.rows.length === 0 && <p class="muted" data-testid="tomorrow-none">{t('tomorrow.none')}</p>}
      {board.rows.map((r: BoardRow) => (
        <div class="card" key={r.slug} data-testid="tomorrow-row" data-state={r.state}>
          <div class="field-head"><button type="button" class="row" data-testid="tomorrow-open" onClick={() => openSheet('tomorrow', r.slug)}><strong>{cropLabel(r.slug)}</strong></button><span class={CHIP[r.state].cls} data-testid="tomorrow-chip">{t(CHIP[r.state].key, { n: formatCrates(Math.abs(r.gap)) })}</span></div>
          <small data-testid="tomorrow-ordered">{t('tomorrow.line', { o: formatCrates(r.ordered), c: formatCrates(r.cut) })}</small>
          <small data-testid="tomorrow-supply">{t('tomorrow.supply', { free: r.free, held: r.held, unknown: r.unknown })}</small>
        </div>
      ))}
      {board.unmapped > 0 && <p class="muted" data-testid="tomorrow-unmapped">{t('tomorrow.unmapped', { n: board.unmapped })}</p>}
    </section>
  );
}

export function Today() {
  const [spraying, setSpraying] = useState(false);
  const [recorded, setRecorded] = useState(false);
  const [harvesting, setHarvesting] = useState(false);
  const [harvested, setHarvested] = useState(false);
  const [sharing, setSharing] = useState(false);
  const [Share, setShare] = useState<((p: { onClose: () => void }) => preact.JSX.Element) | undefined>(undefined);   // the share card is loaded when it is first opened: it is not part of the first load (JS budget)
  const openShare = () => { void import('./ShareCard').then((m) => { setShare(() => m.ShareCard); setSharing(true); }); };
  const [planning, setPlanning] = useState(false); const [plannedDay, setPlannedDay] = useState<string | undefined>(undefined); const [observing, setObserving] = useState(false); const [observed, setObserved] = useState(false);
  const [planned, setPlanned] = useState(false);
  const [history, setHistory] = useState(false);
  useBack(spraying || harvesting || planning || observing || history || sharing, () => { setSpraying(false); setHarvesting(false); setPlanning(false); setHistory(false); setSharing(false); setObserving(false); }, spraying || harvesting || planning);
  const rows = [useRows('parcels'), useRows('plantings'), useRows('products'), useRows('stock_lots'), useRows('crops')];
  const [parcels, plantings, products, lots, crops] = rows;
  const labelRows = useRows('label_uses'); const jobs = useRows('jobs'); const workers = useRows('workers'); const links = useRows('job_plantings'); const sprays = useRows('job_spray');
  const weatherRows = useWeather();
  const weatherOf = new Map(weatherRows.map((w) => [w.parcel_id, parseDays(w.days)] as const));
  const harvestRows = useRows('job_harvest');
  const doneToday = doneRecords(athensToday(new Date()) ?? '', sprays.rows ?? [], harvestRows.rows ?? [], jobs.rows ?? [], links.rows ?? [], plantings.rows ?? [], (id) => nameOf(workers.rows?.find((w) => w.id === id) ?? {}), (id) => nameOf(products.rows?.find((p) => p.id === id) ?? {}), usePhoneDestinations());
  const jobLineBase = (j: Row): string => [...new Set(links.rows?.filter((l) => l.job_id === j.id).map((l) => plantings.rows?.find((p) => p.id === l.planting_id)).filter((p): p is Row => !!p).map((p) => t('spray.planting', { crop: nameOf(crops.rows?.find((c) => c.id === p.crop_id) ?? {}), parcel: text(parcels.rows?.find((x) => x.id === p.parcel_id)?.name) })) ?? [])].concat(text(workers.rows?.find((w) => w.id === j.worker_id)?.name), typeof j.planned_for === 'string' && j.planned_for !== '' ? formatDate(j.planned_for) : '').filter(Boolean).join(' · ');
  const jobLine = (j: Row): string => [kindTitle(j as { kind?: unknown }), jobLineBase(j)].filter((x) => x !== undefined && x !== '').join(' · ');
  const urgentPlanting = (p: Row): string | undefined => {          // the planting on that parcel whose waiting period is the reason (unknown first, then the earliest running one)
    const waits = live(plantings).filter((x) => x.parcel_id === p.id).map((x) => ({ id: String(x.id), w: plantingWait(String(x.id), now, links.rows ?? [], sprays.rows ?? [], plantings.rows ?? [], labelRows.rows ?? []) }));
    return (waits.find((x) => x.w.state === 'unknown') ?? waits.find((x) => x.w.state === 'running'))?.id;
  };
  const hub = jobHub(jobs.rows ?? [], athensToday(new Date()) ?? '');
  const jobGroups = hub.open;
  const lateLine = (j: Row): string => { const n = daysLate(text(j.planned_for), athensToday(new Date()) ?? ''); return n === undefined ? '' : t('ui.job.late', { n }); };
  const openJobs = [...jobGroups.overdue, ...jobGroups.today, ...jobGroups.tomorrow, ...jobGroups.later];
  const live = (q: Rows) => q.rows?.filter((r) => !r.deleted_at) ?? [];
  const demo = activeFarm.value !== realFarmId.value;
  const loaded = rows.every((q) => q.rows);
  const has = live(parcels).length + live(plantings).length + live(products).length + live(lots).length + (demo ? live(crops).length : 0) > 0;
  if (sharing && Share) return <Share onClose={() => setSharing(false)} />;
  if (observing) return <ObservationForm onDone={(saved) => { setObserving(false); setObserved(saved); }} />;
  if (planning) return <JobForm startDay={plannedDay} onDone={(saved) => { setPlanning(false); setPlannedDay(undefined); setPlanned(saved); }} />;
  if (harvesting) return <HarvestForm onDone={(saved) => { setHarvesting(false); setHarvested(saved); }} />;
  if (spraying) return <SprayForm onDone={(saved) => { setSpraying(false); setRecorded(saved); }} />;
  if (history) return <History readOnly={demo} onBack={() => setHistory(false)} />;

  const now = instantOf(new Date()) ?? '';
  const cards: FieldCard[] = live(parcels).map((p) => {
    const c = cutFromParcel(p.id, now, plantings.rows ?? [], links.rows ?? [], sprays.rows ?? [], labelRows.rows ?? []);
    const crops_ = [...new Set(live(plantings).filter((x) => x.parcel_id === p.id).map((x) => nameOf(crops.rows?.find((c2) => c2.id === x.crop_id) ?? {})))].join(', ');
    return { weather: fieldWeather(weatherOf.get(p.id) ?? [], athensToday(new Date()) ?? ''), p, state: c.state, at: c.state === 'from' ? c.at : '', late: c.state === 'from' && c.late === true, source: c.state === 'from' ? t(c.source === 'manual' ? 'cut.source.manual' : 'cut.source.label') : '', crops: crops_ };
  });
  const ct = cutToday(live(parcels), live(plantings), links.rows ?? [], sprays.rows ?? [], (id) => nameOf(crops.rows?.find((c2) => c2.id === id) ?? {}), now, labelRows.rows ?? []);
  const rings: Rings = new Map(ct.lines.filter((l) => l.state === 'from').map((l) => { const since = runningSince(l.id, now, links.rows ?? [], sprays.rows ?? [], plantings.rows ?? [], labelRows.rows ?? []); return [l.id, since === undefined ? undefined : waitRing(since, l.at, now)] as const; }));
  const urgent = cards.find((c) => c.state === 'unknown') ?? cards.filter((c) => c.state === 'from').sort((a, b) => a.at.localeCompare(b.at))[0];
  const today = athensToday(new Date()) ?? '';
  const rei = reiToday(live(parcels), now, today, plantings.rows ?? [], links.rows ?? [], sprays.rows ?? [], labelRows.rows ?? []);
  const showInstall = isIos(navigator.userAgent, navigator.maxTouchPoints) && !(matchMedia('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true);      // iPhone Safari that is not on the Home Screen yet
  return (
    <section class="today">
      <AppBar heading={t('today.title')}
        subtitle={<><span data-testid="brand">{APP_NAME_EL}</span>{' · '}<span data-testid="today-date">{today ? formatDate(today) : ''}</span>{' · '}<span data-testid="today-farm">{farmLabel(activeFarm.value)}</span></>}
        actions={loaded && has ? <><Bell id="owner" /><button type="button" class="share-btn" data-testid="share-open" aria-label={t('ui.share.button')} onClick={openShare}><Icon name="share" /></button></> : undefined} />
      {showInstall && <ListRow icon={<Icon name="share" />} heading={t('ui.install.card')} meta={t('ui.install.card.meta')} onClick={() => openSheet('install', 'all')} testid="install-open" />}
      {rows.some((q) => q.failed) && <ErrorState onRetry={retry} />}
      {/* the confirmation of the record just saved sits on the FIRST screen (queue item 8b): the farmer comes back here at the top and must see it without scrolling */}
      {observed && <p class="msg" role="status" data-testid="observe-saved">{t('ui.quick.saved')}</p>}
      {observed && <SavedWhere testid="observe-saved-where" />}
      {planned && <p class="msg" role="status" data-testid="job-saved">{t('job.saved')}</p>}
      {planned && <SavedWhere testid="job-saved-where" />}
      {harvested && <p class="msg" role="status" data-testid="harvest-saved">{t('harvest.saved')}</p>}
      {harvested && <SavedWhere testid="harvest-saved-where" />}
      {recorded && <p class="msg" role="status" data-testid="spray-saved">{t('spray.saved')}</p>}
      {recorded && <SavedWhere testid="spray-saved-where" />}
      {loaded && !has && <Welcome />}
      {loaded && !has && (
        <EmptyState art="parcels" message={t('welcome.start')} actionLabel={t('parcel.add')} onAction={() => { openParcelForm.value = true; tab.value = 'parcels'; }} secondLabel={t('more.loadDemo')} onSecond={() => void loadDemo()} />
      )}
      {loaded && has && (
        <section class="cond" data-testid="conditions" aria-label={t('today.weather')}>
          <button type="button" class="cond-title" data-testid="weather-open" onClick={() => openSheet('weather', 'farm')}><span>{t('today.weather')}</span><span aria-hidden="true" class="chev" /></button>
          <WeatherStrip perParcel={[...weatherOf.values()]} />
          {rei.length > 0 && (
            <div class="rei-today" data-testid="rei-today" aria-label={t('rei.today.aria')}>
              {rei.map((l) => <div class="cond-line" key={l.parcelId} data-testid="rei-line" data-state={l.state}><span class="badge blocked">{reiTextOf(l, t)}</span></div>)}
            </div>
          )}
          {urgent && (
            <div class="cond-line urgent-line" data-testid="urgent" aria-label={t('today.urgent')}>
              <span aria-hidden="true"><Icon name={BADGE[urgent.state].mark} /></span>
              <strong>{urgent.state === 'unknown' ? t('today.urgent.unknown', { parcel: text(urgent.p.name) }) : t('today.urgent.wait', { d: formatDate(athensDayOfInstant(urgent.at)), crop: urgent.crops.split(', ')[0] ?? '', parcel: text(urgent.p.name) })}</strong>
              <button type="button" class="btn quiet" data-testid="urgent-action" onClick={() => { const id = urgentPlanting(urgent.p); if (id) openSheet('wait', id); else setHistory(true); }}>{t('today.urgent.action')}</button>
            </div>
          )}
          <TodayRegister data={{ sprays: sprays.rows ?? [], links: links.rows ?? [], plantings: plantings.rows ?? [], parcels: parcels.rows ?? [], crops: crops.rows ?? [], products: products.rows ?? [], workers: workers.rows ?? [], lots: lots.rows ?? [] }} />
        </section>
      )}
      {loaded && has && <TodayNumbers harvests={harvestRows.rows ?? []} />}
      {loaded && has && (
        <div class="pair">
          <button class="btn secondary big" data-testid="spray-open" data-fab-yield onClick={() => setSpraying(true)}><span class="btn-ico" aria-hidden="true"><Icon name="sprayer" size="var(--icon-md)" /></span>{t('spray.add')}</button>
          <button class="btn secondary big" data-testid="harvest-open" data-fab-yield onClick={() => setHarvesting(true)}><span class="btn-ico" aria-hidden="true"><Icon name="crate" size="var(--icon-md)" /></span>{t('harvest.add')}</button>
        </div>
      )}
      {loaded && has && <CutTodaySection ct={ct} rings={rings} harvests={harvestRows.rows ?? []} />}
      {/* dv-9: the Εργασίες block. «+ Ανάθεση» sits in its header; late and today's jobs are cards; tomorrow and later are ONE row to the jobs sheet; what was done today is ONE list */}
      {loaded && has && (
        <div class="cut-head jobs-head" data-testid="jobs-head">
          <h2>{t('tasks.title')}</h2>
          <button class="btn secondary jobs-add" data-testid="job-open" data-fab-yield aria-label={t('job.add.plus')} onClick={() => setPlanning(true)}>{t('job.assign.short')}</button>
        </div>
      )}
      {/* dt-8 (32): all four counts are 0 → no line of zeros; the one empty-state sentence is itself the way into the «Εργασίες» sheet (recurring jobs live there) */}
      {loaded && has && openJobs.length === 0 && (tasksLine(hub.counts) === ''
        ? <button type="button" class="muted tasks-counts" data-testid="jobs-none" onClick={() => openSheet('jobs', 'all')}>{t('today.jobs.none')}</button>
        : <p class="muted" data-testid="jobs-none">{t('today.jobs.none')}</p>)}
      {CARD_GROUPS.map(([key, label]) => jobGroups[key].length > 0 && (
        <section key={key} data-testid={`jobs-${key}`}>
          <h3 class={key === 'overdue' ? 'late' : undefined}>{t(label)} <span class="count" data-testid={`jobs-count-${key}`}>{jobGroups[key].length}</span></h3>
          {jobGroups[key].map((j) => <div class="card" key={j.id} data-testid="job-planned">{jobLine(j)}{key === 'overdue' && <small class="late" data-testid="job-late">{lateLine(j)}</small>}</div>)}
        </section>
      ))}
      {loaded && has && tasksLine(hub.counts) !== '' && <button type="button" class="row tasks-counts" data-testid="tasks-counts" onClick={() => openSheet('jobs', 'all')}><span>{upcomingLine(hub.open.tomorrow.length, hub.open.later.length)}</span><span aria-hidden="true" class="chev" /></button>}
      {loaded && has && (
        <section data-testid="today-who">
          <h3>{t('jobs.group.done')}</h3>
          {hub.doneToday.length > 0 && <div data-testid="jobs-done">{hub.doneToday.map((j) => <div class="card" key={j.id} data-testid="job-done-today">{jobLine(j)}<small>{formatDateTime(text(j.done_at))}</small></div>)}</div>}
          {doneToday.length > 0 && <div class="card"><TodayDone records={doneToday} /></div>}
          {hub.doneToday.length === 0 && doneToday.length === 0 && <small class="muted" data-testid="today-who-none">{t('today.who.none')}</small>}
        </section>
      )}
      {loaded && has && <TomorrowSection rows={{ crops: crops.rows ?? [], plantings: plantings.rows ?? [], links: links.rows ?? [], sprays: sprays.rows ?? [], harvests: harvestRows.rows ?? [], labels: labelRows.rows ?? [] }} />}
      {loaded && has && <QuickAdd onSpray={() => setSpraying(true)} onHarvest={() => setHarvesting(true)} onObserve={() => setObserving(true)} onJob={() => { setPlannedDay(nextDay(athensToday(new Date()) ?? '')); setPlanning(true); }} />}
      {/* «today-counts» is the marker ~100 specs wait for («Σήμερα is drawn with its data»); since dv-6 it wraps the last row, the planting count itself lives in the Φυτά header */}
      {loaded && has && <div data-testid="today-counts"><button class="row" data-testid="history-open" onClick={() => setHistory(true)}><span>{t('history.all')}</span><span aria-hidden="true" class="chev" /></button></div>}
    </section>
  );
}
