import { activeFarm, realFarmId } from '../db';
import { t } from '../i18n';
import { DetailSheet } from './ds/DetailSheet';
import { openSheet, sheetFrom } from './nav';
import { PlantingSheet } from './PlantingSheet';
import type { SheetProps } from './sheets';
import { useRows } from './useRows';

/** hata-46: one planting from a crop's sheet: the SAME planting sheet the crop page opens. Close (or Back) returns to the sheet that opened it (the crop's, a job's or a field's; the crop's after a reload); a planting that no longer exists says so. */
export function PlantingById({ id, close }: SheetProps) {
  const plantings = useRows('plantings'); const parcels = useRows('parcels');
  if (!plantings.rows || !parcels.rows) return null;
  const p = plantings.rows.find((x) => x.id === id && !x.deleted_at);
  if (!p) return <DetailSheet heading={t('ui.sheet.notfound.head')} onClose={close} testid="sheet-notfound"><p class="ds-muted">{t('ui.sheet.notfound.body')}</p></DetailSheet>;
  const cropId = p.crop_id;
  const back = sheetFrom.value?.planting === id ? sheetFrom.value.from : undefined;   // hata-47: Close returns to the sheet that opened it (crop, job or field)
  return <PlantingSheet p={p} plantings={plantings.rows} parcels={parcels.rows} demo={activeFarm.value !== realFarmId.value} onClose={back ? () => openSheet(back.kind, back.id) : typeof cropId === 'string' ? () => openSheet('crop', cropId) : close} />;
}
