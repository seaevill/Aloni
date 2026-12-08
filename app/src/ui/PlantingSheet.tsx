import { useState } from 'preact/hooks';
import { dataVersion, db } from '../db';
import { formatDate, t, type I18nKey } from '../i18n';
import { formatArea, formatQty, tempNumber } from '../i18n/format';
import { athensToday, validDate } from '../plantings/planting';
import { plantingMarks } from '../plantings/marks';
import { archived, restored } from '../parcels/parcel';   // generic: set / clear deleted_at
import { put } from '../repo';
import type { Row } from '../db/schema';
import { DetailSheet } from './ds';
import { EditTrail } from './EditTrail';
import { FertPlanCard } from './FertPlanCard';
import { ParcelSketch } from './ParcelSketch';
import { STATUS_KEYS } from './PlantingForm';
import { ParcelWeatherSheet } from './ParcelWeatherSheet';
import { SaveFailed } from './SaveFailed';
import { showUndo } from './Toast';
import { useSubmit } from './useSubmit';

const text = (v: unknown): string => (typeof v === 'string' ? v : typeof v === 'number' ? String(v) : '');

/** The app's own status word of a planting; a status it does not know gets none. */
export const plantingStatusKey = (p: Row): I18nKey | undefined => (STATUS_KEYS as Record<string, I18nKey>)[text(p.status)];
/** «0,6 στρ. · Δευ 16 Νοε · Σε ανάπτυξη · variety · lot»: an unknown area is written as unknown (formatArea), never left out or defaulted. */
export const plantingLine = (p: Row, withStatus: boolean): string => { const d = text(p.sown_on); const sk = withStatus ? plantingStatusKey(p) : undefined; return [formatArea(p.area_str as string | number), validDate(d) ? formatDate(d) : '', sk ? t(sk) : '', text(p.variety), text(p.lot_label)].filter((x) => x !== '').join(' · '); };

/** hata-46: the ONE planting sheet (field, area, date, status, sketch, fertiliser plan, one «Καιρός ›» row to the field's weather (dv-34), edit, archive, trail). The crop page and the crop sheet on Σήμερα both open this component; `onEdit` is given only where the edit form is reachable. */
export function PlantingSheet({ p, plantings, parcels, demo, onClose, onEdit }: { p: Row; plantings: Row[]; parcels: Row[]; demo: boolean; onClose: () => void; onEdit?: (p: Row) => void }) {
  const [weatherOpen, setWeatherOpen] = useState(false);
  const parcel = parcels.find((x) => x.id === p.parcel_id);
  const { busy, failed, submit } = useSubmit(true);   // hata-143c: the sheet closes only once the archive is written; a refused write keeps it open and says so
  const archive = async () => {
    await put(db, 'plantings', archived(p, new Date().toISOString()));
    onClose(); dataVersion.value++;
    showUndo(t('planting.archived'), async () => { await put(db, 'plantings', restored(p, new Date().toISOString())); dataVersion.value++; });
  };
  const marks = parcel ? plantingMarks(text(parcel.area_str), plantings.filter((x) => x.parcel_id === p.parcel_id && !x.deleted_at).map((x) => ({ id: text(x.id), area: text(x.area_str) }))) : [];
  return (
    <DetailSheet heading={text(parcel?.name) || t('value.unknown')} onClose={onClose} testid="planting">
      <p class="muted">{plantingLine(p, true)}</p>
      <div data-testid="crop-sketch">{parcel && <><ParcelSketch boundary={parcel.boundary} sample={demo ? parcel.sketch : undefined} marks={marks} highlight={text(p.id)} clipKey={`cd-${text(p.id)}`} /><small class="sketch-note">{marks.length > 0 ? t('ui.sketch.note') : t('ui.sketch.unknown')}</small></>}</div>
      <FertPlanCard plantingId={String(p.id)} sownOn={text(p.sown_on)} areaStr={text(p.area_str)} />
      {parcel && <button type="button" class="row" data-testid="crop-weather-open" onClick={() => setWeatherOpen(true)}><span>{t('today.weather')}</span><span aria-hidden="true" class="chev" /></button>}
      {parcel && weatherOpen && <ParcelWeatherSheet parcel={parcel} onClose={() => setWeatherOpen(false)} />}
      {!demo && onEdit && <button class="row" data-testid="planting-edit" onClick={() => onEdit(p)}><span>{t('edit.open')}</span><span aria-hidden="true" class="chev" /></button>}
      <EditTrail row={p} />
      {!demo && <SaveFailed failed={failed} />}
      {!demo && <button class="btn quiet" disabled={busy} onClick={() => void submit(archive)}>{t('planting.archive')}</button>}
    </DetailSheet>
  );
}
