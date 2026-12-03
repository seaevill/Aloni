import { formatDate, t } from '../i18n';
import { harvestGate } from '../spray/harvest';
import { athensDayOfInstant, instantOf } from '../spray/time';
import { plantingWait, runningSince, waitRing } from '../summary/wait';
import { unknownWaitCauses } from '../summary/wait-cause';
import { Chip } from './ds/Chip';
import { DetailSheet, SheetFact } from './ds/DetailSheet';
import { WaitRing } from './ds/WaitRing';
import { ListRow } from './ds/Surfaces';
import { CropIcon } from './illustrations/crops/CropIcon';
import { Icon } from './icons/Icon';
import { nameOf } from './screens';
import { openProductFrom, openSheet } from './nav';
import { reiToday } from '../summary/rei';
import { reiText } from './ReiLines';
import { athensToday } from '../plantings/planting';
import { registerSheet, type SheetProps } from './sheets';
import { anyFailed, useRows } from './useRows';
import type { Row } from '../db/schema';

// «Αναμονή»: the sheet behind a cut card. A running wait gets the ring (days left, percent elapsed); an unknown wait says WHY and shows no ring; a finished wait says so. All from the recorded spraying and the SIGNED label of the
// planting's own crop, by the same gate as the harvest check. Nothing here shortens a waiting period or gives a dose.
const CAUSE = { no_label: 'ui.wait.cause.no_label', unsigned: 'ui.wait.cause.unsigned', changed: 'ui.wait.cause.changed', missing_value: 'ui.wait.cause.missing_value', other: 'ui.wait.cause.other' } as const;      // literal keys (the dead-key test reads them)
const day = (iso: string | undefined): string => { const d = athensDayOfInstant(iso); return d === '' ? '' : formatDate(d); };

function WaitSheet({ id, close }: SheetProps) {
  const plantings = useRows('plantings'); const parcels = useRows('parcels'); const crops = useRows('crops'); const links = useRows('job_plantings'); const sprays = useRows('job_spray'); const labels = useRows('label_uses'); const products = useRows('products');
  const unreadable = anyFailed(plantings, crops, links, sprays, labels);   // hata-132: the same five tables as the cut lines (hata-130): a table the phone could not read is not an empty one, so the wait is «unknown», never «over»
  if (!unreadable && (!plantings.rows || !crops.rows)) return null;
  const planting = plantings.rows?.find((p) => p.id === id);
  if (plantings.rows && !planting) return <DetailSheet heading={t('ui.sheet.notfound.head')} onClose={close} testid="sheet-notfound"><p class="ds-muted">{t('ui.sheet.notfound.body')}</p></DetailSheet>;
  const crop = planting ? (crops.rows ?? []).find((c) => c.id === planting.crop_id) as Row | undefined : undefined;
  const parcel = (parcels.rows ?? []).find((p) => p.id === planting?.parcel_id);
  const now = instantOf(new Date()) ?? '';
  const w = plantingWait(id, now, links.rows ?? [], sprays.rows ?? [], plantings.rows ?? [], labels.rows ?? [], unreadable);
  const gate = harvestGate(id, now, links.rows ?? [], sprays.rows ?? [], plantings.rows ?? [], labels.rows ?? []);
  const since = w.state === 'running' ? runningSince(id, now, links.rows ?? [], sprays.rows ?? [], plantings.rows ?? [], labels.rows ?? []) : undefined;
  const ring = w.state === 'running' && since !== undefined && w.until !== undefined ? waitRing(since, w.until, now) : undefined;
  const rei = parcel ? reiToday([parcel], now, athensToday(new Date()) ?? '', plantings.rows ?? [], links.rows ?? [], sprays.rows ?? [], labels.rows ?? [], unreadable)[0] : undefined;   // hata-77: the field's own re-entry line (display only; the gate above is unchanged)
  const causes = w.state === 'unknown' && !unreadable ? unknownWaitCauses(id, now, links.rows ?? [], sprays.rows ?? [], plantings.rows ?? [], labels.rows ?? []).map((c) => ({ ...c, product: (products.rows ?? []).find((p) => p.id === c.productId && !p.deleted_at) })) : [];   // ev-41: the product(s) behind an unknown wait, by the name in the farm's data (an unreadable table has no such cause)
  const source = !gate.ok && gate.source === 'manual' ? t('ui.wait.source.manual') : t('ui.wait.source.label');
  const heading = crop ? nameOf(crop) : t('ui.unknown');
  return (
    <DetailSheet heading={heading} icon={crop ? <CropIcon slug={String(crop.slug)} size="calc(var(--tile) - var(--sp-16))" /> : <Icon name="hourglass" />} onClose={close} testid="sheet-wait">
      <p class="ds-muted">{parcel ? nameOf(parcel) : t('ui.unknown')}</p>
      {ring && <div class="ds-ring-block"><WaitRing big daysLeft={ring.daysLeft} percent={ring.percent} /></div>}
      {w.state === 'running' && w.until !== undefined && <Chip tone="warn">{t('ui.wait.until', { d: day(w.until) })}</Chip>}
      {w.state === 'unknown' && <><Chip tone="unknown">{t('ui.wait.unknown.chip')}</Chip>{!unreadable && <p class="ds-muted" data-testid="sheet-why">{t('ui.wait.unknown.why')}</p>}
        {causes.map((c) => <p key={`${c.productId}-${c.cause}`} class="ds-muted" data-testid="sheet-cause">{t(CAUSE[c.cause], { p: c.product ? nameOf(c.product) : t('ui.unknown') })}</p>)}</>}
      {w.state === 'free' && w.lastSprayAt !== undefined && <Chip tone="ready">{t('ui.wait.over')}</Chip>}
      {rei && <p class="badge blocked bi" data-testid="sheet-rei"><Icon name="lock" size="var(--icon-sm)" /> {reiText(rei, t)}</p>}
      {w.state === 'running' && !ring && <p class="ds-muted" data-testid="sheet-why">{t('ui.wait.noring')}</p>}
      <SheetFact name={t('ui.wait.sprayed')} value={day(since ?? w.lastSprayAt)} unknown={unreadable ? t('value.unknown') : t('ui.wait.sprayed.none')} />
      <SheetFact name={t('ui.wait.ends')} value={w.state === 'running' ? day(w.until) : undefined} unknown={w.state === 'unknown' ? t('ui.wait.ends.unknown') : t('ui.wait.ends.none')} />
      {w.state === 'running' && <SheetFact name={t('ui.wait.source')} value={source} />}
      <p class="ds-muted">{t('ui.wait.note')}</p>
      {causes.filter((c) => c.product).map((c) => <ListRow key={String(c.productId)} testid="wait-product-open" heading={t('ui.wait.open.product', { p: nameOf(c.product as Row) })} onClick={() => openProductFrom(String(c.productId), { kind: 'wait', id })} />)}
      {crop && <ListRow heading={t('ui.wait.open.crop')} onClick={() => openSheet('crop', String(crop.id))} />}
    </DetailSheet>
  );
}
registerSheet('wait', WaitSheet);
