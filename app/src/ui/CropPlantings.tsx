import { useState } from 'preact/hooks';
import { t } from '../i18n';
import type { Row } from '../db/schema';
import type { Wait } from '../summary/wait';
import { Chip, CropIcon } from './ds';
import { PlantingSheet, plantingLine, plantingStatusKey } from './PlantingSheet';
import { UnsyncedMark } from './states';
import { waitLine } from './waitLine';
import { reiWhen } from './ReiLines';
import type { ReiLine } from '../summary/rei';

const text = (v: unknown): string => (typeof v === 'string' ? v : typeof v === 'number' ? String(v) : '');

/** dv-18: the ONE «Φυτεύσεις» list of a crop. A row says where, how much, since when, the status and the wait; it opens the planting sheet (sketch, fertiliser plan, folded 14-day weather, edit, archive, trail). */
export function CropPlantings({ slug, mine, plantings, parcels, demo, waitOf, reiOf, onEdit }: { slug: string; mine: Row[]; plantings: Row[]; parcels: Row[]; demo: boolean; waitOf: (p: Row) => Wait; reiOf: ReadonlyMap<string, ReiLine>; onEdit: (p: Row) => void }) {
  const [openId, setOpenId] = useState<string | undefined>(undefined);
  const parcelName = (p: Row): string => text(parcels.find((x) => x.id === p.parcel_id)?.name);
  const shown = mine.find((p) => p.id === openId);
  return (
    <section class="crop-plantings" data-testid="crop-plantings-list">
      <h2>{t('ui.crops.plantings')}</h2>
      {mine.length === 0 && <p class="muted">{t('list.empty')}</p>}
      {mine.map((p) => { const rei = reiOf.get(String(p.parcel_id)); return (
        <div class="card crop-planting-row" key={p.id}>
          <button type="button" class="row" data-testid="detail-planting" onClick={() => setOpenId(String(p.id))}>
            <span class="crop-planting-text">
              <span class="planting-art"><CropIcon slug={slug} size="var(--tile-sm)" /></span>
              <span class="crop-planting-head"><strong>{parcelName(p) || t('value.unknown')}</strong>{plantingStatusKey(p) && <Chip tone="info">{t(plantingStatusKey(p)!)}</Chip>}</span>
              <small class="crop-planting-line">{plantingLine(p, false)}</small>
              <small class="crop-planting-wait" data-testid="planting-wait">{waitLine(waitOf(p), rei && reiWhen(rei, t))}</small>
            </span><span aria-hidden="true" class="chev" />
          </button>
          <UnsyncedMark id={String(p.id)} />
        </div>
      ); })}
      {shown && <PlantingSheet p={shown} plantings={plantings} parcels={parcels} demo={demo} onClose={() => setOpenId(undefined)} onEdit={onEdit} />}
    </section>
  );
}
