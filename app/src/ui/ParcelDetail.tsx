import { useEffect, useState } from 'preact/hooks';
import { activeFarm, db } from '../db';
import { loadCuts, type CutRecord } from '../cuts/cuts';
import type { Work } from '../fieldwork/fieldwork';
import { ParcelCut, METHOD_KEYS } from './ParcelCut';
import { formatDate, formatDateTime, t, type I18nKey } from '../i18n';
import { formatArea, formatQty, tempNumber } from '../i18n/format';
import { athensToday, validDate } from '../plantings/planting';
import { cutFromParcel } from '../spray/harvest';
import { effectiveSprays } from '../spray/spray';
import { instantOf } from '../spray/time';
import { parcelTimeline, TIMELINE_MAX, type TimelineEvent } from '../summary/timeline';
import { parcelFreeCount } from '../summary/wait';
import { reiToday } from '../summary/rei';
import { dayOf, parseDays, provenance } from '../weather/strip';
import type { Row } from '../db/schema';
import { BackBar } from './BackBar';
import { ParcelSketch } from './ParcelSketch';
import { WaterCard } from './WaterCard';
import { KaekCard } from './KaekCard';
import { ParcelYield } from './ParcelYield';
import { FieldWorkCard } from './FieldWorkCard';
import { plantingMarks } from '../plantings/marks';
import { Chip, CropIcon, DetailSheet, SheetFact } from './ds';
import { EditTrail } from './EditTrail';
import { TOPO_KEYS } from './ParcelForm';
import { STATUS_KEYS } from './PlantingForm';
import { nameOf } from './screens';
import { cropFromParcelId, openCropId, tab } from './nav';
import { anyFailed, useRows } from './useRows';
import { useWeather } from './useWeather';
import './parcel-page.css';

const OBS_KEYS: Record<string, I18nKey> = { dew: 'worker.kind.dew', frost_damage: 'worker.kind.frost_damage', disease: 'worker.kind.disease', pest: 'worker.kind.pest', other: 'worker.kind.other' };
const text = (v: unknown): string => (typeof v === 'string' ? v : typeof v === 'number' ? String(v) : '');
const SHOWN = 10;   // the Χρονολόγιο shows this many lines, «Όλο το ιστορικό ›» the rest (up to TIMELINE_MAX)

/** Tapped from the parcel list (prototype «Parcel detail»): a sketch, the facts, today's weather, the plantings and the last sprayings on THIS parcel. Everything is read from the same records; nothing is decided here. */
export function ParcelDetail({ parcel, onBack, onEdit, onAnalyses, readOnly }: { parcel: Row; onBack: () => void; onEdit: () => void; onAnalyses: () => void; readOnly: boolean }) {
  const labelRows = useRows('label_uses'); const plantings = useRows('plantings'); const crops = useRows('crops'); const links = useRows('job_plantings'); const sprays = useRows('job_spray'); const products = useRows('products'); const harvests = useRows('job_harvest'); const observations = useRows('observations');
  const weather = useWeather();
  const [weatherOpen, setWeatherOpen] = useState(false);
  const [allShown, setAllShown] = useState(false);
  const [cuts, setCuts] = useState<CutRecord[]>([]);
  const [work, setWork] = useState<Work[]>([]);
  const reloadCuts = () => void loadCuts(db, activeFarm.value).then(setCuts);
  useEffect(reloadCuts, [parcel.id]);
  const mine = (plantings.rows ?? []).filter((p) => p.parcel_id === parcel.id && !p.deleted_at);
  const now = instantOf(new Date()) ?? '';
  const unreadable = anyFailed(crops, plantings, links, sprays, labelRows);   // hata-132: a table the phone could not read is not an empty one: the wait is «unknown», never «free» (the same five tables as hata-130)
  const cut = cutFromParcel(parcel.id, now, plantings.rows ?? [], links.rows ?? [], sprays.rows ?? [], labelRows.rows ?? [], unreadable);
  const free = parcelFreeCount(String(parcel.id), now, plantings.rows ?? [], links.rows ?? [], sprays.rows ?? [], labelRows.rows ?? [], unreadable);
  const rei = reiToday([parcel], now, athensToday(new Date()) ?? '', plantings.rows ?? [], links.rows ?? [], sprays.rows ?? [], labelRows.rows ?? [], unreadable)[0];
  const marks = plantingMarks(text(parcel.area_str), mine.map((p) => ({ id: text(p.id), area: text(p.area_str) })));
  const labels = Object.fromEntries(mine.map((p) => [text(p.id), nameOf(crops.rows?.find((c) => c.id === p.crop_id) ?? {}) || t('value.unknown')]));   // dv-38b: the crops' names go ON the drawing
  const [unfit, setUnfit] = useState<string[]>([]);   // the plantings whose name does not fit their strip: a numbered circle on the drawing + the same number in the legend under it
  const rest = marks.length > 0 && marks[marks.length - 1]!.to < 0.995;   // the part of the field no planting covers
  const jobIds = new Set((links.rows ?? []).filter((l) => mine.some((p) => p.id === l.planting_id)).map((l) => l.job_id));
  const last = effectiveSprays((sprays.rows ?? []).filter((s) => jobIds.has(s.job_id))).sort((a, b) => text(b.sprayed_at).localeCompare(text(a.sprayed_at)));
  const stream = parcelTimeline(parcel.id, plantings.rows ?? [], links.rows ?? [], effectiveSprays(sprays.rows ?? []), harvests.rows ?? [],
    { crop: (id) => nameOf(crops.rows?.find((c) => c.id === id) ?? {}), product: (id) => nameOf(products.rows?.find((p) => p.id === id) ?? {}) },
    cuts.filter((c) => c.parcel_id === parcel.id), { work, observations: observations.rows ?? [] });
  const eventLine = (e: TimelineEvent): string => (e.kind === 'sown' ? [t('timeline.sown', { crop: e.crop }), e.archived ? t('ui.yield.archived.tag') : ''].filter(Boolean).join(' · ')
    : e.kind === 'cut' ? t('timeline.cut', { method: t(METHOD_KEYS[e.method]) })
    : e.kind === 'fertilise' ? [t('timeline.fertilise', { form: e.nForm }), e.kgPerStr ? t('timeline.fertilise.kg', { n: formatQty(e.kgPerStr.replace(',', '.')) }) : ''].filter(Boolean).join(' · ')
    : e.kind === 'irrigate' ? [t('timeline.irrigate'), e.m3 ? t('timeline.irrigate.m3', { n: formatQty(e.m3.replace(',', '.')) }) : '', e.minutes ? t('timeline.irrigate.min', { n: formatQty(e.minutes) }) : ''].filter(Boolean).join(' · ')
    : e.kind === 'observation' ? [t('timeline.observation', { what: t((OBS_KEYS[e.what] ?? 'worker.kind.other') as I18nKey) }), e.note ?? ''].filter(Boolean).join(' · ')
    : e.kind === 'harvest' ? [t('timeline.harvest', { crop: e.crop, n: formatQty(e.crates) }), e.archived ? t('ui.yield.archived.tag') : ''].filter(Boolean).join(' · ')
      : [t('timeline.spray', { product: e.product }), e.crops.join(', '), e.archived ? t('ui.yield.archived.tag') : '', e.reiUntil ? t('timeline.rei', { d: formatDateTime(e.reiUntil) }) : '', e.phiUntil ? t('timeline.phi', { d: formatDateTime(e.phiUntil) }) : ''].filter(Boolean).join(' · '));
  const eventDate = (e: TimelineEvent): string => (e.kind === 'sown' || e.kind === 'cut' || e.kind === 'fertilise' || e.kind === 'irrigate' ? (validDate(e.at) ? formatDate(e.at) : '') : formatDateTime(e.at));
  const waterCrops = [...new Set(mine.map((p) => String(p.crop_id)))].flatMap((cid) => { const crop = crops.rows?.find((c) => c.id === cid); return crop ? [{ crop, areas: mine.filter((p) => String(p.crop_id) === cid).map((p) => text(p.area_str)) }] : []; });
  const days = parseDays(weather.find((w) => w.parcel_id === parcel.id)?.days);
  const wx = dayOf(days, athensToday(new Date()) ?? '');
  const weatherSource = provenance([days], Date.now());
  const wxLine = wx && wx.tmin !== undefined && wx.tmax !== undefined ? [t('wx.temp', { min: tempNumber(wx.tmin), max: tempNumber(wx.tmax) }), wx.rain !== undefined ? t('wx.rain', { mm: formatQty(wx.rain) }) : '', wx.gust !== undefined ? t('wx.gust', { kmh: formatQty(wx.gust) }) : ''].filter((x) => x !== '').join(' · ') : t('today.weather.none');
  const cropOf = (planting: Row) => crops.rows?.find((crop) => crop.id === planting.crop_id);
  const plantingLine = (p: Row): string => { const d = text(p.sown_on); return validDate(d) ? formatDate(d) : ''; };
  const statusKey = (p: Row): I18nKey | undefined => (STATUS_KEYS as Record<string, I18nKey>)[text(p.status)];   // the app's own status words; a status it does not know gets no chip
  const cutLine = cut.state === 'free' ? t('cut.free') : cut.state === 'unknown' ? t('cut.unknown') : t('cut.from', { d: formatDateTime(cut.at) });
  const lastSpray = last[0];
  const lastSprayLine = unreadable ? t('value.unknown') : lastSpray ? [nameOf(products.rows?.find((p) => p.id === lastSpray.product_id) ?? {}) || t('value.unknown'), formatDateTime(text(lastSpray.sprayed_at))].join(' · ') : t('spray.empty');
  const topoKey = (TOPO_KEYS as Record<string, I18nKey>)[text(parcel.topo_class)];
  const rows: Array<[I18nKey, string]> = [
    ['detail.topo', topoKey ? t(topoKey) : t('ui.unknown')],
    ['detail.elevation', parcel.elevation_m === undefined || parcel.elevation_m === null ? t('ui.unknown') : `${formatQty(parcel.elevation_m as number | string)} m`],
    ['detail.osde', text(parcel.opekepe_code) || t('ui.unknown')],
  ];
  const openCrop = (crop: Row | undefined) => { if (!crop) return; cropFromParcelId.value = text(parcel.id); openCropId.value = String(crop.id); tab.value = 'crops'; };   // the crop page lives in the Φυτά tab
  const shownEvents = allShown ? stream : stream.slice(0, SHOWN);
  return (
    <section class="detail parcel-page" data-testid="parcel-detail">
      <BackBar onBack={onBack} testId="detail-back" />
      {/* The page header: the drawing, the name and the facts that decide the day (area, how many plantings can be cut, re-entry, last spray, today's weather). The same records feed the sections below. */}
      <div class={cut.state === 'unknown' ? 'card facts key-facts parcel-head field blocked' : 'card facts key-facts parcel-head'} data-testid="detail-key">
        <div class="parcel-head-draw">
          <ParcelSketch boundary={parcel.boundary} sample={readOnly ? parcel.sketch : undefined} marks={marks} labels={labels} onUnfit={setUnfit} band clipKey={`pd-${text(parcel.id)}`} />
          {(unfit.length > 0 || rest) && <ul class="sketch-legend" data-testid="sketch-legend">
            {unfit.map((id, k) => { const pl = mine.find((x) => text(x.id) === id); return <li key={id} data-testid="sketch-legend-item"><span class="sketch-num" data-testid="sketch-legend-num">{k + 1}</span><CropIcon slug={text(crops.rows?.find((c) => c.id === pl?.crop_id)?.slug)} size="var(--icon-md)" />{labels[id]}</li>; })}
            {rest && <li data-testid="sketch-rest"><span class="sketch-swatch" aria-hidden="true" />{t('cut.none')}</li>}
          </ul>}
          {marks.length > 0 && <small class="sketch-note" data-testid="sketch-note">{t('ui.sketch.note')}</small>}
          {mine.length > 0 && marks.length === 0 && <small class="sketch-note" data-testid="sketch-unknown">{t('ui.sketch.unknown')}</small>}
        </div>
        <div class="parcel-head-name">
          <h1 tabIndex={-1}>{text(parcel.name)}</h1>
          <div class="fact"><span>{t('detail.area')}</span><strong>{formatArea(parcel.area_str as string | number)}</strong></div>
          {free.free > 0 && free.free < free.total && <small data-testid="detail-cut-mixed">{t('detail.cut.mixed', { n: formatQty(free.free), m: formatQty(free.total) })}</small>}
          <small data-testid="detail-cut">{cutLine}</small>
        </div>
        {rei && <div class="badge blocked bi" data-testid="detail-rei" data-state={rei.state}>{rei.state === 'running' ? t('rei.today.running', { d: formatDateTime(rei.until) }) : t('rei.today.unknown')}</div>}
        <div class="fact stack"><span>{t('detail.lastspray')}</span><strong data-testid="detail-key-spray">{lastSprayLine}</strong></div>
        <button type="button" class="row" data-testid="detail-weather" onClick={() => setWeatherOpen(true)}>
          <span><span class="sr-only">{t('detail.weather')} </span>{wxLine}</span><span class="chev" aria-hidden="true" />
        </button>
      </div>
      {weatherOpen && <DetailSheet heading={t('detail.weather')} onClose={() => setWeatherOpen(false)} testid="parcel-weather-source">
        <h3>{text(parcel.name)}</h3>
        {wx ? <>
          <p>{wxLine}</p>
          <SheetFact name={t('wx.wind')} value={wx.wind === undefined ? undefined : t('wx.kmh', { v: formatQty(wx.wind) })} />
          <SheetFact name={t('ui.weather.source')} value={weatherSource?.names.join(', ')} unknown={t('value.unknown')} />
          <SheetFact name={t('ui.weather.issued')} value={weatherSource?.issued ? formatDateTime(weatherSource.issued) : undefined} unknown={t('ui.weather.issued.unknown')} />
        </> : <p>{t('ui.weather.none.why')}</p>}
      </DetailSheet>}
      <h2>{t('detail.plantings')}</h2>
      {mine.length === 0 && <p class="muted">{t('list.empty')}</p>}
      {mine.map((p) => {
        const crop = cropOf(p);
        const label = nameOf(crop ?? {}) || t('value.unknown');
        const sk = statusKey(p);
        return <button type="button" class="card planting-open" key={p.id} data-testid="detail-planting" disabled={!crop} onClick={() => openCrop(crop)}>
          <span class="planting-art"><CropIcon slug={text(crop?.slug)} size="var(--tile-sm)" /></span>
          <span class="planting-text"><strong data-testid="planting-sketch-label">{label} {formatArea(p.area_str as string | number)}</strong><small>{plantingLine(p)}</small></span>
          {sk && <Chip tone="info">{t(sk)}</Chip>}
          <span class="chev" aria-hidden="true" />
        </button>;
      })}
      <h2>{t('timeline.title')}</h2>
      <div class="parcel-timeline" data-testid="timeline">
        {stream.length === 0 && <p class="muted">{t('timeline.empty')}</p>}
        {shownEvents.map((e) => <div class="card" key={`${e.kind}-${e.id}`} data-testid="timeline-event" data-kind={e.kind} data-at={e.at}>{eventLine(e)}<small>{eventDate(e)}</small></div>)}
      </div>
      {!allShown && stream.length > SHOWN && <button type="button" class="row" data-testid="timeline-all" onClick={() => setAllShown(true)}><span>{t('history.all')}</span><span class="chev" aria-hidden="true" /></button>}
      {allShown && stream.length === TIMELINE_MAX && <p class="muted" data-testid="timeline-cap">{t('timeline.cap', { n: TIMELINE_MAX })}</p>}
      <FieldWorkCard parcelId={String(parcel.id)} days={days} onChange={setWork} />
      <ParcelCut parcelId={String(parcel.id)} cuts={cuts} onChange={reloadCuts} />
      <ParcelYield parcel={parcel} work={work} plantings={plantings.rows ?? []} harvests={harvests.rows ?? []} cropName={(pid) => nameOf(crops.rows?.find((c) => c.id === (plantings.rows ?? []).find((p) => p.id === pid)?.crop_id) ?? {})} cropById={(cid) => nameOf(crops.rows?.find((c) => c.id === cid) ?? {})} />
      <WaterCard days={days} crops={waterCrops} />
      <div class="card facts" data-testid="parcel-facts">{rows.map(([k, v]) => <div class="fact" key={k}><span>{t(k)}</span><strong>{v}</strong></div>)}</div>
      <KaekCard parcelId={String(parcel.id)} readOnly={readOnly} />
      <button class="row" data-testid="analysis-open" onClick={onAnalyses}><span>{t('analysis.open')}</span><span aria-hidden="true" class="chev" /></button>
      {!readOnly && <button class="row" data-testid="parcel-edit" onClick={onEdit}><span>{t('edit.open')}</span><span aria-hidden="true" class="chev" /></button>}
      <EditTrail row={parcel} />
    </section>
  );
}
