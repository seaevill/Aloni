import { onIos, isStandalone } from '../backup/warnings';
import { StorageLine } from './Backup';
import './InstallSheet';
import { ListRow } from './ds/Surfaces';
import { Bell } from './Bell';
import type { ComponentChildren } from 'preact';
import { useEffect, useState } from 'preact/hooks';
import { useBack } from './backstack';
import { APP_NAME_EL } from '../config';
import { activeFarm, dataVersion, db, loadDemo, realFarmId, farmLabel } from '../db';
import { daysLate, jobHub } from '../summary/jobs';
import { cutRequest, openParcelForm, openSheet, tab } from './nav';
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
import { DemoLoadError, runDemo } from './demoAction';
import { nameOf, retry } from './screens';
import { anyFailed, sprayWrittenAt, useRows, type Rows, text } from './useRows';
import { dayOf, parseDays, type Day } from '../weather/strip';
import { WeatherStrip } from './WeatherCard';
import { doneRecords, jobsWithoutRecord, lastHarvestOf } from '../summary/today';
import { lastCutDay, skippedToday, whatHappened } from '../summary/what-happened';
import { TodayDone, usePhoneDestinationState } from './TodayDone';
import { TodayRegister } from './TodayRegister';
import { LoadsLine, useLoadsData, type LoadRows } from './LoadsBoard';
import { AppBar, BigNum, Chip, CropIcon, type Tone } from './ds';
import { Icon } from './icons/Icon';
import { reiByParcel, reiToday } from '../summary/rei';
import { useReiFirst } from './reiFirst';
import { reiText as reiTextOf, reiWhen } from './ReiLines';
import { cutToday, type CutLine, type CutToday } from '../summary/cutlist';
import { nextDay } from '../orders/tomorrow';
import { useWeather } from './useWeather';
import { openCropSheet } from './TodaySheetsLazy';
import './WaitSheet';
import './WeatherSheet';
import './JobsSheet';
import { lazyScreen } from './lazyScreen';
import { WaitRing } from './ds/WaitRing';
import { plantingWait } from '../summary/wait';
import { kindTitle } from './jobkind';
import type { Row } from '../db/schema';

const CutCardOrders = lazyScreen(() => import('./CutCardOrders').then((m) => m.CutCardOrders));   // rk-1 (4b-5): late-loaded, the first load has no room for it

// Σήμερα (Design 2): the date and the farm, ONE big card for the most urgent thing, the weather strip (empty until the data exists), a card per field with its cut counter,
// today's jobs and «+ Ανάθεση εργασίας». The records of the past live on their own screen («Ιστορικό»). Nothing here decides anything: the numbers come from the same functions as before.

/** Symbols that mean the same in every language (a word always sits next to them: colour is never the only signal). */
const MARK = { blocked: 'lock', wait: 'clock', info: 'info' } as const;      // drawn icons by tone (a text glyph such as × looked like a close button)
const CARD_GROUPS = [['overdue', 'jobs.group.overdue'], ['today', 'jobs.group.today']] as const;   // dv-9: tomorrow and later are no cards on Σήμερα, they are one row (upcomingLine) to the jobs sheet
const SP = ' ';
const BADGE = { unknown: { cls: 'badge blocked', mark: MARK.blocked }, from: { cls: 'badge unsigned', mark: MARK.wait }, free: { cls: 'badge neutral', mark: MARK.info } } as const;
/** dt-8 (32): a part of the task counts that says 0 is left out (same wording, same order as «tasks.counts»). */
const tasksLine = (c: { overdue: number; today: number; upcoming: number; doneToday: number }): string => t('tasks.counts', { o: c.overdue, t: c.today, u: c.upcoming, d: c.doneToday }).split(' · ').filter((part) => !/^0\s/.test(part)).join(' · ');
/** dv-9: «Αύριο 2 · Αργότερα 2», the one row that stands for the jobs of tomorrow and later (a part that says 0 is left out, dt-8 32). With nothing upcoming the row only names the sheet it opens. */
const upcomingLine = (tomorrow: number, later: number): string => {
  const parts = [tomorrow > 0 ? `${t('jobs.group.tomorrow')} ${tomorrow}` : '', later > 0 ? `${t('jobs.group.later')} ${later}` : ''].filter((x) => x !== '');
  return parts.length === 0 ? t('tasks.title') : parts.join(' · ');
};

interface FieldCard { weather: string; p: Row; state: 'free' | 'from' | 'unknown'; at: string; late: boolean; source: string; crops: string }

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
  free: { tone: 'ready', key: 'cut.line.free' },
  from: { tone: 'hold', key: 'cut.line.from' },
  unknown: { tone: 'unknown', key: 'cut.line.unknown' },
} as const satisfies Record<CutLine['state'], { tone: Tone; key: string }>;
const sourceText = (src: CutLine['source']): string => t(src === 'manual' ? 'cut.source.manual' : 'cut.source.label');
const lineText = (l: CutLine): string => (l.state === 'from' ? t(LINE.from.key, { d: formatDateTime(l.at) }) : t(LINE[l.state].key));

/** «Κοπή σήμερα»: one line per growing planting (green free, red waiting until a date, amber waiting period missing); a parcel with nothing growing says so. */
type Rings = ReadonlyMap<string, { daysLeft: number; percent: number } | undefined>;
/** The button's name for a screen reader: «Κοπή · crop · field» (existing texts only; the visible text stays «Κοπή»). */
const cutName = (crop: string, parcel: string): string => [t('ui.today.cutBtn'), t('spray.planting', { crop, parcel })].join(' · ');
// rk-1 (4b-3): ONE row for Σήμερα and for the «Κοπή» sheet, so nothing a row says can be missing from the sheet when the rows leave Σήμερα.
export function CutRow({ l, rings, harvests, slug, onCut, cutTestId = 'cut-harvest' }: { l: CutToday['lines'][number]; rings: Rings; harvests: readonly Row[]; slug: string; onCut?: (plantingId: string) => void; cutTestId?: string }) {
  const ring = rings.get(l.id);
  const explain = l.state !== 'free';     // a waiting or unknown planting opens the sheet that explains the wait; a free one opens its crop
  const last = l.state === 'free' ? lastHarvestOf(l.id, harvests) : undefined;   // dv-8: the free row says when this planting was last cut and how many crates (only from the logged harvests)
  const lastLine = last === undefined ? '' : [t('cut.last', { d: formatDate(athensDayOfInstant(last.at)) }), last.crates === undefined ? '' : tn('harvest.count', last.crates)].filter((x) => x !== '').join(' · ');
  const badge = <span data-testid="cut-line" data-fab-keep="chip">{l.rei ? <Chip tone={LINE.from.tone}>{reiWhen(l.rei, t)}</Chip> : <Chip tone={LINE[l.state].tone}>{lineText(l)}</Chip>}</span>;   // hata-50: a planting on a field with a re-entry line shows that wording, never «ελεύθερη»   // dv-38a: the same status chip as the lists (icon + word + fill)
  // hata-77: a row held only by its field's re-entry line opens the wait sheet too (it shows that line), not the crop
  const row = (
    <button type="button" class="card cutline" data-testid="cut" data-state={l.rei ? 'from' : l.state} onClick={() => (explain || l.rei !== undefined ? openSheet('wait', l.id) : openCropSheet(l.cropId))}>
      <span class="cut-art"><CropIcon slug={slug} size="var(--tile-sm)" /></span>
      <span class="cut-body">
        <span class="field-head"><strong>{l.crop}</strong><span class="muted">{l.parcel}</span>{ring && <WaitRing daysLeft={ring.daysLeft} percent={ring.percent} />}{!explain && badge}</span>
        {lastLine !== '' && <small data-testid="cut-last">{lastLine}</small>}
        {explain && badge}
        {l.state === 'from' && l.source === 'manual' && <small data-testid="cut-source-manual" data-fab-keep>{sourceText(l.source)}</small>}
        {l.late && <span class="badge warn" data-testid="cut-late" data-fab-keep>{t('cut.late')}</span>}
      </span>
    </button>
  );
  // dv-24: a FREE row (no wait, no re-entry line; the caller passes `onCut` only for those) has a «Κοπή» button that opens the harvest form with this planting chosen. The form re-checks it when it opens.
  return onCut && l.state === 'free' && l.rei === undefined ? <div class="cut-row">{row}<button type="button" class="btn secondary cut-go" data-testid={cutTestId} aria-label={cutName(l.crop, l.parcel)} onClick={() => onCut(l.id)}>{t('ui.today.cutBtn')}</button></div> : row;
}

/** The Κοπή block (rk-1 4c-2, Bora 2026-12-22): Σήμερα shows the card (the free-plantings number opens «Λίστα κοπής»), the waiting/unknown count (opens the same sheet) and the fields without a planting.
 *  The planting rows are drawn only in that sheet (CutRow above). Presentation only: same numbers, same states. */
function CutTodaySection({ ct, loadRows, cards, actions, onRecord }: { ct: CutToday; loadRows: LoadRows; cards: ComponentChildren; actions: ComponentChildren; onRecord: () => void }) {
  const attention = ct.lines.filter((l) => l.state !== 'free' || l.rei !== undefined);   // hata-50: a «free» planting on a field with a re-entry line counts as held (the big number counts the same rows as the sheet's «Χωρίς αναμονή»)
  const free = ct.lines.filter((l) => l.state === 'free' && l.rei === undefined);
  const emptyLine = `${ct.noPlanting.map((p) => text(p.name)).join(' · ')}: ${t('cut.none')}`;
  return (
    <section data-testid="cut-today" aria-label={t('cut.today')}>
      <div class="cut-head cut-card" data-testid="cut-head" data-fab-yield data-tag={t('cut.today')}>
        <div class="cut-title"><h2 class="sr-only">{t('ui.today.forCut')}</h2><p class="muted cut-note" data-testid="cut-note">{t('ui.today.forCut.note')}</p></div>
        <div class="cut-buttons">
          <button type="button" class="cut-count" data-testid="num-cut" onClick={() => openSheet('cut', 'today')}><span class="cut-num"><strong>{loadRows.unreadable === true ? t('value.unknown') : formatQty(free.length)}</strong>{loadRows.unreadable !== true && <> <span>{tn('ui.today.plantings', free.length)}</span></>}</span><span class="cut-list">{t('ui.today.cutList')}</span></button>
          {/* rk-1 (4b-7): the harvest button of Σήμερα, on the card as drawn; it never chooses a planting */}
          <button type="button" class="cut-record" data-testid="harvest-open" data-fab-yield aria-label={t('harvest.add')} onClick={onRecord}>{t('harvest.save')}</button>
        </div>
        <CutCardOrders />
      </div>
      {attention.length > 0 && <button type="button" class="row cut-held" data-testid="today-held" data-fab-keep onClick={() => openSheet('cut', 'today')}><span class={attention.some((l) => l.state === 'from' || l.rei !== undefined) ? 'badge blocked' : 'badge unsigned'}>{tn('ui.today.holdUnknown', attention.length)}</span><span aria-hidden="true" class="chev" /></button>}
      {cards}
      {actions}
      {ct.noPlanting.length > 0 && <p class="muted cut-empty" data-testid="cut-empty">{emptyLine}</p>}
      <LoadsLine rows={loadRows} />
    </section>
  );
}

export function Today() {
  const [spraying, setSpraying] = useState(false);
  const [recorded, setRecorded] = useState(false); const [mixOnFile, setMixOnFile] = useState('');
  const [harvesting, setHarvesting] = useState(false);
  const [cutPlanting, setCutPlanting] = useState<string | undefined>(undefined);   // dv-24: the planting of the «Κοπή» button that opened the form
  const [harvested, setHarvested] = useState(false);
  const [sharing, setSharing] = useState(false);
  const [Share, setShare] = useState<((p: { onClose: () => void }) => preact.JSX.Element) | undefined>(undefined);   // the share card is loaded when it is first opened: it is not part of the first load (JS budget)
  const openShare = () => { void import('./ShareCard').then((m) => { setShare(() => m.ShareCard); setSharing(true); }); };
  const [planning, setPlanning] = useState(false); const [plannedDay, setPlannedDay] = useState<string | undefined>(undefined); const [observing, setObserving] = useState(false); const [observed, setObserved] = useState(false);
  const [planned, setPlanned] = useState(false);
  const [history, setHistory] = useState(false);
  const reiFirst = useReiFirst();   // hata-185: called before the early returns below
  useBack(spraying || harvesting || planning || observing || history || sharing, () => { setSpraying(false); setHarvesting(false); setPlanning(false); setHistory(false); setSharing(false); setObserving(false); }, spraying || harvesting || planning);
  useEffect(() => { if (spraying) setRecorded(false); if (harvesting) setHarvested(false); }, [spraying, harvesting]);   // hata-168d: a «saved» line is cleared when its form is OPENED, never when closed unsaved (the late «saved» of an abandoned save stays)
  const asked = cutRequest.value;
  useEffect(() => { if (asked === undefined) return; cutRequest.value = undefined; setCutPlanting(asked); setHarvesting(true); }, [asked]);
  const rows = [useRows('parcels'), useRows('plantings'), useRows('products'), useRows('stock_lots'), useRows('crops')];
  const [parcels, plantings, products, lots, crops] = rows;
  const labelRows = useRows('label_uses'); const jobs = useRows('jobs'); const workers = useRows('workers'); const links = useRows('job_plantings'); const sprays = useRows('job_spray');
  const weatherRows = useWeather();
  const weatherOf = new Map(weatherRows.map((w) => [w.parcel_id, parseDays(w.days)] as const));
  const harvestRows = useRows('job_harvest');
  const phone = usePhoneDestinationState();
  useLoadsData();   // hata-110: kept up to date while a form is open, so the loads line comes back with the right text in the first frame
  const doneToday = doneRecords(athensToday(new Date()) ?? '', sprays.rows ?? [], harvestRows.rows ?? [], jobs.rows ?? [], links.rows ?? [], plantings.rows ?? [], (id) => nameOf(workers.rows?.find((w) => w.id === id) ?? {}), (id) => nameOf(products.rows?.find((p) => p.id === id) ?? {}), phone.dest);
  const jobLineBase = (j: Row): string => [...new Set(links.rows?.filter((l) => l.job_id === j.id).map((l) => plantings.rows?.find((p) => p.id === l.planting_id)).filter((p): p is Row => !!p).map((p) => t('spray.planting', { crop: nameOf(crops.rows?.find((c) => c.id === p.crop_id) ?? {}), parcel: text(parcels.rows?.find((x) => x.id === p.parcel_id)?.name) })) ?? [])].concat(text(workers.rows?.find((w) => w.id === j.worker_id)?.name), typeof j.planned_for === 'string' && j.planned_for !== '' ? formatDate(j.planned_for) : '').filter(Boolean).join(' · ');
  const jobLine = (j: Row): string => [kindTitle(j as { kind?: unknown }), jobLineBase(j)].filter((x) => x !== undefined && x !== '').join(' · ');
  const urgentPlanting = (p: Row): string | undefined => {          // the planting on that parcel whose waiting period is the reason (unknown first, then the earliest running one)
    const waits = live(plantings).filter((x) => x.parcel_id === p.id).map((x) => ({ id: String(x.id), w: plantingWait(String(x.id), now, links.rows ?? [], sprays.rows ?? [], plantings.rows ?? [], labelRows.rows ?? [], anyFailed(crops, plantings, links, sprays, labelRows)) }));
    return (waits.find((x) => x.w.state === 'unknown') ?? waits.find((x) => x.w.state === 'running'))?.id;
  };
  const hub = jobHub(jobs.rows ?? [], athensToday(new Date()) ?? '');
  const jobGroups = hub.open;
  const lateLine = (j: Row): string => { const n = daysLate(text(j.planned_for), athensToday(new Date()) ?? ''); return n === undefined ? '' : tn('ui.job.late', n); };
  const named = (id: string): string => nameOf(crops.rows?.find((c) => c.id === id) ?? parcels.rows?.find((x) => x.id === id) ?? {});
  const lateDays = jobGroups.overdue.map((j) => daysLate(text(j.planned_for), athensToday(new Date()) ?? '')).filter((n): n is number => n !== undefined);
  const sprayRead = Math.min(links.ver, sprays.ver) >= sprayWrittenAt;   // hata-168: rows read BEFORE the last spraying are not this day's state: a slow read or a Back during the save shows «loading», never «free»
  const ready = phone.loaded && sprayRead && [harvestRows, sprays, jobs, links, workers].every((q) => q.rows !== null);   // dl-1: every table the sentences read has loaded (they load one by one: a half-loaded day would say «no cut» or leave the last-cut line out)
  const happened = whatHappened({ records: doneToday, name: named, skipped: skippedToday(hub.skippedToday, links.rows ?? [], plantings.rows ?? []), lateDays, lastCutDay: lastCutDay(harvestRows.rows ?? [], athensToday(new Date()) ?? ''), destUnread: phone.failed });
  const doneJobs = jobsWithoutRecord(hub.doneToday, sprays.rows ?? [], harvestRows.rows ?? [], athensToday(new Date()) ?? '');   // hata-56: a closed job and its record are one row
  const openJobs = [...jobGroups.overdue, ...jobGroups.today, ...jobGroups.tomorrow, ...jobGroups.later];
  const live = (q: Rows) => q.rows?.filter((r) => !r.deleted_at) ?? [];
  const demo = activeFarm.value !== realFarmId.value;
  const loaded = rows.every((q) => q.rows);
  const holdsRead = sprayRead && [labelRows, links, sprays].every((q) => q.rows !== null || q.failed);   // q-2z: the re-entry lines, the urgent line and the cut count are computed from these three tables (they load after the first five): drawn before them, the screen said «11 plantings» and no REI line for a moment. A table the phone could not read counts as read: the screen then says «unknown» (hata-129)
  const readFailed = rows.some((q) => q.failed) || jobs.failed;   // lp-9 (round 2): the jobs table too: «no jobs» is never said about a table nobody could read
  const has = live(parcels).length + live(plantings).length + live(products).length + live(lots).length + (demo ? live(crops).length : 0) > 0;
  const canRecord = rows.every((q) => q.rows || q.failed) && (has || readFailed);   // hata-135: a table the phone could not read hides the blocks built from it, NOT the buttons that record: the forms judge their own reads (unknown / blocked)
  const condShown = canRecord && holdsRead;   // lp-10: the conditions card (and the re-entry line in it) is drawn when every read has ANSWERED, also when one failed: the re-entry line then says «άγνωστο» for every field (reiToday, hata-130); before, the error band alone stood in its place and the safety line vanished
  if (sharing && Share) return <Share onClose={() => setSharing(false)} />;
  if (observing) return <ObservationForm onDone={(saved) => { setObserving(false); setObserved(saved); }} />;
  if (planning) return <JobForm startDay={plannedDay} onDone={(saved) => { setPlanning(false); setPlannedDay(undefined); setPlanned(saved); }} />;
  if (harvesting) return <HarvestForm preselect={cutPlanting} onDone={(saved, left) => { if (!left) { setHarvesting(false); setCutPlanting(undefined); } if (saved) setHarvested(true); }} />;
  if (spraying) return <SprayForm onDone={(saved, left, onFile) => { if (!left) setSpraying(false); if (saved) { setRecorded(true); setMixOnFile((onFile ?? []).join(' · ')); } }} />;
  if (history) return <History readOnly={demo} onBack={() => setHistory(false)} />;

  const now = instantOf(new Date()) ?? '';
  const unreadable = anyFailed(crops, plantings, links, sprays, labelRows);   // hata-130: the same five tables as the loads line (hata-129): a table the phone could not read is not an empty one
  const cards: FieldCard[] = live(parcels).map((p) => {
    const c = cutFromParcel(p.id, now, plantings.rows ?? [], links.rows ?? [], sprays.rows ?? [], labelRows.rows ?? [], unreadable);
    const crops_ = [...new Set(live(plantings).filter((x) => x.parcel_id === p.id).map((x) => nameOf(crops.rows?.find((c2) => c2.id === x.crop_id) ?? {})))].join(', ');
    return { weather: fieldWeather(weatherOf.get(p.id) ?? [], athensToday(new Date()) ?? ''), p, state: c.state, at: c.state === 'from' ? c.at : '', late: c.state === 'from' && c.late === true, source: c.state === 'from' ? t(c.source === 'manual' ? 'cut.source.manual' : 'cut.source.label') : '', crops: crops_ };
  });
  const today = athensToday(new Date()) ?? '';
  const rei = reiToday(live(parcels), now, today, plantings.rows ?? [], links.rows ?? [], sprays.rows ?? [], labelRows.rows ?? [], unreadable || parcels.failed);
  const ct = cutToday(live(parcels), live(plantings), links.rows ?? [], sprays.rows ?? [], (id) => nameOf(crops.rows?.find((c2) => c2.id === id) ?? {}), now, labelRows.rows ?? [], reiByParcel(rei), unreadable);
  const urgent = cards.find((c) => c.state === 'unknown') ?? cards.filter((c) => c.state === 'from').sort((a, b) => a.at.localeCompare(b.at))[0];
  const showInstall = onIos() && !isStandalone();      // iPhone Safari that is not on the Home Screen yet
  // rk-1 (4b-4): the record buttons come right after the cut card and its held count, above the order line; they are drawn alone when there is no cut block (a table that could not be read keeps them, hata-135)
  // rk-1 (4b-7): with a cut block, the harvest button is the card's «Καταγραφή»; only the spraying one stays below, so Σήμερα never has two harvest buttons
  const recordHarvest = () => { setCutPlanting(undefined); setHarvesting(true); };
  const actions = (onCard: boolean) => (
    <>
      <StorageLine />
      {canRecord && (
        <div class="pair">
          <button class="btn secondary big" data-testid="spray-open" data-fab-yield onClick={() => setSpraying(true)}><span class="btn-ico" aria-hidden="true"><Icon name="sprayer" size="var(--icon-md)" /></span>{t('spray.add')}</button>
          {!onCard && <button class="btn secondary big" data-testid="harvest-open" data-fab-yield onClick={recordHarvest}><span class="btn-ico" aria-hidden="true"><Icon name="crate" size="var(--icon-md)" /></span>{t('harvest.add')}</button>}
        </div>
      )}
    </>
  );
  const cutShown = loaded && holdsRead && has;
  const raiseRei = reiFirst && cutShown;   // hata-185: without a cut block the cards are already right under the weather
  const reiCard = rei.length > 0 && (
    <div class="rei-today" data-testid="rei-today" aria-label={t('rei.today.aria')}>
      {rei.map((l) => <div class="cond-line" key={l.parcelId} data-testid="rei-line" data-fab-keep data-state={l.state} data-tag={t('ui.today.tag.rei')}><span class="badge blocked">{reiTextOf(l, t)}</span></div>)}
    </div>
  );
  // rk-1 (4c): as in the drawing, the re-entry, wait and register cards follow the cut card (before the record button); without a cut block they stay right under the weather
  const safetyCards = condShown && (
    <section class="cond cond-cards" data-testid="today-cards">
      {!raiseRei && reiCard}
      {urgent && (
        <div class="cond-line urgent-line" data-testid="urgent" data-fab-keep data-tag={t('ui.today.tag.wait')} aria-label={t('today.urgent')}>
          <span aria-hidden="true"><Icon name={BADGE[urgent.state].mark} /></span>
          <strong>{urgent.state === 'unknown' ? t('today.urgent.unknown', { parcel: text(urgent.p.name) }) : t('today.urgent.wait', { d: formatDate(athensDayOfInstant(urgent.at)), crop: urgent.crops.split(', ')[0] ?? '', parcel: text(urgent.p.name) })}</strong>
          <button type="button" class="btn quiet" data-testid="urgent-action" onClick={() => { const id = urgentPlanting(urgent.p); if (id) openSheet('wait', id); else setHistory(true); }}>{t('today.urgent.action')}</button>
        </div>
      )}
      {!readFailed && <TodayRegister data={{ sprays: sprays.rows ?? [], links: links.rows ?? [], plantings: plantings.rows ?? [], parcels: parcels.rows ?? [], crops: crops.rows ?? [], products: products.rows ?? [], workers: workers.rows ?? [], lots: lots.rows ?? [] }} />}
    </section>
  );
  return (
    <section class="today">
      <AppBar heading={t('today.title')}
        subtitle={<><span data-testid="brand">{APP_NAME_EL}</span>{' · '}<span data-testid="today-date">{today ? formatDate(today) : ''}</span>{' · '}<span data-testid="today-farm">{farmLabel(activeFarm.value)}</span></>}
        actions={loaded && has ? <><Bell id="owner" /><button type="button" class="share-btn" data-testid="share-open" aria-label={t('ui.share.button')} onClick={openShare}><Icon name="share" /></button></> : undefined} />
      {showInstall && <ListRow icon={<Icon name="share" />} heading={t('ui.install.card')} meta={t('ui.install.card.meta')} onClick={() => openSheet('install', 'all')} testid="install-open" />}
      {readFailed && <ErrorState onRetry={retry} />}
      {/* the confirmation of the record just saved sits on the FIRST screen (queue item 8b): the farmer comes back here at the top and must see it without scrolling */}
      {observed && <p class="msg" role="status" data-testid="observe-saved">{t('ui.quick.saved')}</p>}
      {observed && <SavedWhere testid="observe-saved-where" />}
      {planned && <p class="msg" role="status" data-testid="job-saved">{t('job.saved')}</p>}
      {planned && <SavedWhere testid="job-saved-where" />}
      {harvested && <p class="msg" role="status" data-testid="harvest-saved">{t('harvest.saved')}</p>}
      {harvested && <SavedWhere testid="harvest-saved-where" />}
      {recorded && <div role="status">   {/* hata-173: a tank mix left before its next product was saved names what IS on file; hata-176: the names are read out with «recorded» */}
        <p class="msg" data-testid="spray-saved">{t('spray.saved')}</p>
        {mixOnFile !== '' && <p class="muted" data-testid="spray-saved-products">{mixOnFile}</p>}
      </div>}
      {recorded && <SavedWhere testid="spray-saved-where" />}
      {loaded && !has && <Welcome />}
      {loaded && !has && (<>
        <EmptyState art="parcels" message={t('welcome.start')} actionLabel={t('parcel.add')} onAction={() => { openParcelForm.value = true; tab.value = 'parcels'; }} secondLabel={t('more.loadDemo')} onSecond={() => void runDemo('today', loadDemo)} />
        <DemoLoadError where="today" />
      </>)}
      {condShown && (
        <section class="cond" data-testid="conditions" aria-label={t('today.weather')}>
          <button type="button" class="cond-title" data-testid="weather-open" onClick={() => openSheet('weather', 'farm')}><span class="sr-only">{t('today.weather')}</span><span aria-hidden="true" class="chev" /></button>
          <WeatherStrip perParcel={[...weatherOf.values()]} />
        </section>
      )}
      {!sprayRead && <p class="muted" role="status" data-testid="today-loading">{t('ui.loading')}</p>}
      {raiseRei && condShown && reiCard && <section class="cond cond-cards" data-testid="today-rei-first">{reiCard}</section>}
      {cutShown
        ? <CutTodaySection ct={ct} cards={safetyCards} actions={actions(true)} onRecord={recordHarvest} loadRows={{ crops: crops.rows ?? [], plantings: plantings.rows ?? [], links: links.rows ?? [], sprays: sprays.rows ?? [], harvests: harvestRows.rows ?? [], labels: labelRows.rows ?? [], unreadable }} />
        : <>{safetyCards}{actions(false)}</>}
      {/* dv-9: the Εργασίες block. «+ Ανάθεση» sits in its header; late and today's jobs are cards; tomorrow and later are ONE row to the jobs sheet; what was done today is ONE list */}
      {loaded && has && (
        <div class="cut-head jobs-head" data-testid="jobs-head">
          <h2>{t('tasks.title')}</h2>
          <button class="btn secondary jobs-add" data-testid="job-open" data-fab-yield aria-label={t('job.add.plus')} onClick={() => setPlanning(true)}>{t('job.assign.short')}</button>
        </div>
      )}
      {/* dt-8 (32): all four counts are 0 → no line of zeros; the one empty-state sentence is itself the way into the «Εργασίες» sheet (recurring jobs live there) */}
      {loaded && has && !jobs.failed && openJobs.length === 0 && (tasksLine(hub.counts) === ''
        ? <button type="button" class="muted tasks-counts" data-testid="jobs-none" onClick={() => openSheet('jobs', 'all')}>{t('today.jobs.none')}</button>
        : <p class="muted" data-testid="jobs-none">{t('today.jobs.none')}</p>)}
      {CARD_GROUPS.map(([key, label]) => jobGroups[key].length > 0 && (
        <section key={key} data-testid={`jobs-${key}`}>
          <h3 class={key === 'overdue' ? 'late' : undefined}>{t(label)} <span class="count" data-testid={`jobs-count-${key}`}>{jobGroups[key].length}</span></h3>
          {jobGroups[key].map((j) => <div class="card" key={j.id} data-testid="job-planned" role="button" tabIndex={0} onClick={() => openSheet('job', j.id)} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openSheet('job', j.id); } }}>{jobLine(j)}{key === 'overdue' && <small class="late" data-testid="job-late">{lateLine(j)}</small>}</div>)}
        </section>
      ))}
      {loaded && has && tasksLine(hub.counts) !== '' && <button type="button" class="row tasks-counts" data-testid="tasks-counts" onClick={() => openSheet('jobs', 'all')}><span>{upcomingLine(hub.open.tomorrow.length, hub.open.later.length)}</span><span aria-hidden="true" class="chev" /></button>}
      {loaded && has && (
        <section data-testid="today-who">
          <h3>{t('ui.wh.title')}</h3>
          {happened.recorded && ready && <div class="what-happened" data-testid="what-happened">{happened.sentences.map((s) => <p key={s.id} data-sentence={s.id}>{s.text}</p>)}</div>}
          {ready && doneJobs.length + doneToday.length > 0 && (
            <details class="fold who-more" data-testid="today-who-more">
              <summary><span>{t('ui.wh.more', { n: doneJobs.length + doneToday.length })}</span><span aria-hidden="true" class="chev" /></summary>
              {doneJobs.length > 0 && <div data-testid="jobs-done">{doneJobs.map((j) => <div class="card" key={j.id} data-testid="job-done-today">{jobLine(j)}<small>{formatDateTime(text(j.done_at))}</small></div>)}</div>}
              {doneToday.length > 0 && <div class="card done-card"><TodayDone records={doneToday} destUnread={phone.failed} /></div>}
            </details>
          )}
          {ready && doneJobs.length === 0 && doneToday.length === 0 && <small class="muted" data-testid="today-who-none">{t('today.who.none')}</small>}
        </section>
      )}
      {canRecord && <QuickAdd onSpray={() => setSpraying(true)} onHarvest={() => setHarvesting(true)} onObserve={() => setObserving(true)} onJob={() => { setPlannedDay(nextDay(athensToday(new Date()) ?? '')); setPlanning(true); }} />}
      {/* «today-counts» is the marker ~100 specs wait for («Σήμερα is drawn with its data»); since dv-6 it wraps the last row, the planting count itself lives in the Φυτά header */}
      {canRecord && <div data-testid="today-counts"><button class="row" data-testid="history-open" onClick={() => setHistory(true)}><span>{t('history.all')}</span><span aria-hidden="true" class="chev" /></button></div>}
    </section>
  );
}
