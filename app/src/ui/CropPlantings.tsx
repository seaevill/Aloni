import { useState } from 'preact/hooks';
import { dateAfterDays } from '@aloni/rules-core';
import { dataVersion, db } from '../db';
import { formatDate, t, type I18nKey } from '../i18n';
import { formatArea, formatQty, tempNumber } from '../i18n/format';
import { athensToday, validDate } from '../plantings/planting';
import { plantingMarks } from '../plantings/marks';
import { archived, restored } from '../parcels/parcel';   // generic: set / clear deleted_at
import { put } from '../repo';
import type { Row } from '../db/schema';
import type { Wait } from '../summary/wait';
import { dayOf, parseDays } from '../weather/strip';
import { Chip, CropIcon, DetailSheet } from './ds';
import { EditTrail } from './EditTrail';
import { FertPlanCard } from './FertPlanCard';
import { ParcelSketch } from './ParcelSketch';
import { STATUS_KEYS } from './PlantingForm';
import { UnsyncedMark } from './states';
import { showUndo } from './Toast';
import { waitLine } from './waitLine';
import { useWeather } from './useWeather';

const text = (v: unknown): string => (typeof v === 'string' ? v : typeof v === 'number' ? String(v) : '');
const DASH = '—';

/** dv-18: the ONE «Φυτεύσεις» list of a crop. A row says where, how much, since when, the status and the wait; it opens the planting sheet (sketch, fertiliser plan, folded 14-day weather, edit, archive, trail). */
export function CropPlantings({ slug, mine, plantings, parcels, demo, waitOf, onEdit }: { slug: string; mine: Row[]; plantings: Row[]; parcels: Row[]; demo: boolean; waitOf: (p: Row) => Wait; onEdit: (p: Row) => void }) {
  const [openId, setOpenId] = useState<string | undefined>(undefined);
  const weather = useWeather();
  const today = athensToday(new Date());
  const parcelName = (p: Row): string => text(parcels.find((x) => x.id === p.parcel_id)?.name);
  const statusKey = (p: Row): I18nKey | undefined => (STATUS_KEYS as Record<string, I18nKey>)[text(p.status)];   // the app's own status words; a status it does not know gets no chip
  const line = (p: Row, withStatus: boolean): string => { const d = text(p.sown_on); const sk = withStatus ? statusKey(p) : undefined; return [formatArea(p.area_str as string | number), validDate(d) ? formatDate(d) : '', sk ? t(sk) : '', text(p.variety), text(p.lot_label)].filter((x) => x !== '').join(' · '); };
  const shown = mine.find((p) => p.id === openId);
  const archive = async (p: Row) => {
    setOpenId(undefined);
    await put(db, 'plantings', archived(p, new Date().toISOString())); dataVersion.value++;
    showUndo(t('planting.archived'), async () => { await put(db, 'plantings', restored(p, new Date().toISOString())); dataVersion.value++; });
  };
  const sketchOf = (p: Row) => {
    const parcel = parcels.find((x) => x.id === p.parcel_id);
    if (!parcel) return null; const onParcel = plantings.filter((x) => x.parcel_id === p.parcel_id && !x.deleted_at);
    const marks = plantingMarks(text(parcel.area_str), onParcel.map((x) => ({ id: text(x.id), area: text(x.area_str) })));
    return <><ParcelSketch boundary={parcel.boundary} sample={parcel.sketch} marks={marks} highlight={text(p.id)} clipKey={`cd-${text(p.id)}`} /><small class="sketch-note">{marks.length > 0 ? t('ui.sketch.note') : t('ui.sketch.unknown')}</small></>;
  };
  const sheetOf = (p: Row) => {
    const days = parseDays(weather.find((record) => record.parcel_id === p.parcel_id)?.days); const dates = today ? Array.from({ length: 14 }, (_, offset) => dateAfterDays(today, offset)) : [];
    return (
      <DetailSheet heading={parcelName(p) || t('value.unknown')} onClose={() => setOpenId(undefined)} testid="planting">
        <p class="muted">{line(p, true)}</p>
        <div data-testid="crop-sketch">{sketchOf(p)}</div>
        <FertPlanCard plantingId={String(p.id)} sownOn={text(p.sown_on)} areaStr={text(p.area_str)} />
        <details class="crop-planting" data-testid="crop-weather">
          <summary>{t('today.weather')}</summary>{days.length === 0 && <p class="muted">{t('today.weather.none')}</p>}
          <ul class="crop-weather-grid">
            {dates.map((date) => {
              if (!date.known) return null;
              const day = dayOf(days, date.value);
              const temperature = day?.tmin !== undefined && day.tmax !== undefined ? t('wx.temp', { min: tempNumber(day.tmin), max: tempNumber(day.tmax) }) : DASH;
              const rain = day?.rain !== undefined ? t('wx.rain', { mm: formatQty(day.rain) }) : undefined;
              if (temperature === DASH && rain === undefined) return null;   // dt-8 (31): a day without a forecast is not a row of dashes
              return <li key={date.value} data-testid="crop-weather-day"><time dateTime={date.value}>{formatDate(date.value)}</time><span>{temperature}</span>{rain && <span>{rain}</span>}</li>;
            })}
          </ul>
        </details>
        {!demo && <button class="row" data-testid="planting-edit" onClick={() => onEdit(p)}><span>{t('edit.open')}</span><span aria-hidden="true" class="chev" /></button>}
        <EditTrail row={p} />
        {!demo && <button class="btn quiet" onClick={() => void archive(p)}>{t('planting.archive')}</button>}
      </DetailSheet>
    );
  };
  return (
    <section class="crop-plantings" data-testid="crop-plantings-list">
      <h2>{t('ui.crops.plantings')}</h2>
      {mine.length === 0 && <p class="muted">{t('list.empty')}</p>}
      {mine.map((p) => (
        <div class="card crop-planting-row" key={p.id}>
          <button type="button" class="row" data-testid="detail-planting" onClick={() => setOpenId(String(p.id))}>
            <span class="crop-planting-text">
              <span class="planting-art"><CropIcon slug={slug} size="var(--tile-sm)" /></span>
              <span class="crop-planting-head"><strong>{parcelName(p) || t('value.unknown')}</strong>{statusKey(p) && <Chip tone="info">{t(statusKey(p)!)}</Chip>}</span>
              <small class="crop-planting-line">{line(p, false)}</small>
              <small class="crop-planting-wait" data-testid="planting-wait">{waitLine(waitOf(p))}</small>
            </span><span aria-hidden="true" class="chev" />
          </button>
          <UnsyncedMark id={String(p.id)} />
        </div>
      ))}
      {shown && sheetOf(shown)}
    </section>
  );
}
