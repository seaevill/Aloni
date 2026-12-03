import { activeFarm, realFarmId } from '../db';
import { formatDateTime, t } from '../i18n';
import { formatArea, formatQty, tempNumber } from '../i18n/format';
import { athensToday } from '../plantings/planting';
import { plantingMarks } from '../plantings/marks';
import { cutFromParcel } from '../spray/harvest';
import { effectiveSprays } from '../spray/spray';
import { instantOf } from '../spray/time';
import { reiToday } from '../summary/rei';
import { dayOf, parseDays } from '../weather/strip';
import { DetailSheet, SheetFact } from './ds/DetailSheet';
import { ListRow } from './ds/Surfaces';
import { nameOf } from './screens';
import { openSheet, openSheetFrom } from './nav';
import type { SheetProps } from './sheets';
import { ParcelSketch } from './ParcelSketch';
import { anyFailed, useRows } from './useRows';
import { useWeather } from './useWeather';

const text = (v: unknown): string => (typeof v === 'string' ? v : typeof v === 'number' ? String(v) : '');

/** hata-47: one field from the fields list («Χωράφια N»), without leaving the tab: the facts at the top of the field's page (drawing, area, cut, re-entry, last spray, today's weather) and its plantings. Read-only; the field's own page (edit, history, analyses) stays in the Χωράφια tab. Close returns to the fields list. */
export function ParcelSheet({ id, close }: SheetProps) {
  const parcels = useRows('parcels'); const plantings = useRows('plantings'); const crops = useRows('crops'); const links = useRows('job_plantings'); const sprays = useRows('job_spray'); const products = useRows('products'); const labels = useRows('label_uses');
  const weather = useWeather();
  if (!parcels.rows) return null;
  const parcel = parcels.rows.find((x) => x.id === id && !x.deleted_at);
  if (!parcel) return <DetailSheet heading={t('ui.sheet.notfound.head')} onClose={close} testid="sheet-notfound"><p class="ds-muted">{t('ui.sheet.notfound.body')}</p></DetailSheet>;
  const demo = activeFarm.value !== realFarmId.value;   // the same condition the Χωράφια page uses for ParcelDetail's readOnly: a sample sketch is drawn in the Demo only
  const back = () => openSheet('parcels', 'all');
  const mine = (plantings.rows ?? []).filter((p) => p.parcel_id === parcel.id && !p.deleted_at);
  const now = instantOf(new Date()) ?? ''; const today = athensToday(new Date()) ?? '';
  const unreadable = anyFailed(crops, plantings, links, sprays, labels);   // hata-132: a table the phone could not read is not an empty one: the wait is «unknown», never «free» (the same five tables as hata-130)
  const cut = cutFromParcel(parcel.id, now, plantings.rows ?? [], links.rows ?? [], sprays.rows ?? [], labels.rows ?? [], unreadable);
  const rei = reiToday([parcel], now, today, plantings.rows ?? [], links.rows ?? [], sprays.rows ?? [], labels.rows ?? [], unreadable)[0];
  const marks = plantingMarks(text(parcel.area_str), mine.map((p) => ({ id: text(p.id), area: text(p.area_str) })));
  const jobIds = new Set((links.rows ?? []).filter((l) => mine.some((p) => p.id === l.planting_id)).map((l) => l.job_id));
  const last = effectiveSprays((sprays.rows ?? []).filter((s) => jobIds.has(s.job_id))).sort((a, b) => text(b.sprayed_at).localeCompare(text(a.sprayed_at)))[0];
  const lastLine = unreadable ? t('value.unknown') : last ? [nameOf(products.rows?.find((p) => p.id === last.product_id) ?? {}) || t('value.unknown'), formatDateTime(text(last.sprayed_at))].join(' · ') : t('spray.empty');
  const wx = dayOf(parseDays(weather.find((w) => w.parcel_id === parcel.id)?.days), today);
  const wxLine = wx && wx.tmin !== undefined && wx.tmax !== undefined ? [t('wx.temp', { min: tempNumber(wx.tmin), max: tempNumber(wx.tmax) }), wx.rain !== undefined ? t('wx.rain', { mm: formatQty(wx.rain) }) : ''].filter((x) => x !== '').join(' · ') : t('today.weather.none');
  return (
    <DetailSheet heading={nameOf(parcel)} onClose={back} testid="sheet-parcel">
      <ParcelSketch boundary={parcel.boundary} sample={demo ? parcel.sketch : undefined} marks={marks} clipKey={`ps-${text(parcel.id)}`} />
      {marks.length > 0 && <small class="sketch-note">{t('ui.sketch.note')}</small>}
      <div data-testid="parcel-sheet-area"><SheetFact name={t('detail.area')} value={formatArea(parcel.area_str as string | number)} /></div>
      <p data-testid="parcel-sheet-cut">{cut.state === 'free' ? t('cut.free') : cut.state === 'unknown' ? t('cut.unknown') : t('cut.from', { d: formatDateTime(cut.at) })}</p>
      {rei && <p data-testid="parcel-sheet-rei">{rei.state === 'running' ? t('rei.today.running', { d: formatDateTime(rei.until) }) : t('rei.today.unknown')}</p>}
      <SheetFact name={t('detail.lastspray')} value={lastLine} />
      <SheetFact name={t('detail.weather')} value={wxLine} />
      <h3>{t('detail.plantings')}</h3>
      {mine.length === 0 && <p class="ds-muted" data-testid="sheet-why">{t('ui.sheet.crop.plantings.none')}</p>}
      {mine.map((p) => <ListRow key={String(p.id)} heading={nameOf(crops.rows?.find((c) => c.id === p.crop_id) ?? {}) || t('ui.unknown')} meta={formatArea(p.area_str as string | number)} onClick={() => openSheetFrom('planting', String(p.id), { kind: 'parcel', id: String(parcel.id) })} />)}
    </DetailSheet>
  );
}
