import { useState } from 'preact/hooks';
import { formatDate, formatDateTime, t } from '../i18n';
import { formatQty } from '../i18n/format';
import { effectiveSprays } from '../spray/spray';
import { athensDayOfInstant, instantOf } from '../spray/time';
import { plantingWait } from '../summary/wait';
import { cropCutCount, cutToday } from '../summary/cutlist';
import { reiByParcel, reiToday } from '../summary/rei';
import { athensToday } from '../plantings/planting';
import { activeFarm, realFarmId } from '../db';
import type { Row } from '../db/schema';
import { BackBar } from './BackBar';
import { CropIcon } from './ds';
import { Icon } from './icons/Icon';
import { CropTips } from './CropTips';
import { CropPace } from './CropPace';
import { CropPlantings } from './CropPlantings';
import { YearCompare } from './YearCompare';
import { SeedCard } from './SeedCard';
import { CropGuide } from './CropGuide';
import { waitLine } from './Sprays';
import { nameOf } from './screens';
import { anyFailed, useRows } from './useRows';

const text = (v: unknown): string => (typeof v === 'string' ? v : typeof v === 'number' ? String(v) : '');

/** Tapped from the crops list: the crop, ONE list of its plantings (a row opens the planting sheet) and the LAST spraying on it with the waiting period read from the record. Information only. */
export function CropDetail({ crop, onBack, onEdit }: { crop: Row; onBack: () => void; onEdit: (p: Row) => void }) {
  const plantings = useRows('plantings'); const parcels = useRows('parcels'); const links = useRows('job_plantings'); const sprays = useRows('job_spray'); const products = useRows('products'); const harvests = useRows('job_harvest'); const labels = useRows('label_uses');
  const [showTips, setShowTips] = useState(false);
  const [showGuide, setShowGuide] = useState(false);
  const demo = activeFarm.value !== realFarmId.value;
  const mine = (plantings.rows ?? []).filter((p) => p.crop_id === crop.id && !p.deleted_at);
  const jobIds = new Set((links.rows ?? []).filter((l) => mine.some((p) => p.id === l.planting_id)).map((l) => l.job_id));
  const last = effectiveSprays((sprays.rows ?? []).filter((s) => jobIds.has(s.job_id))).sort((a, b) => text(b.sprayed_at).localeCompare(text(a.sprayed_at)))[0];
  const now = instantOf(new Date()) ?? '';
  const unreadable = anyFailed(plantings, links, sprays, labels, parcels);   // hata-132: a table the phone could not read is not an empty one: the wait is «unknown», never «free» (the same tables as hata-130, minus the crops list this page does not read; al-01a: the fields too, the re-entry line is drawn from them)
  const waitOf = (p: Row) => plantingWait(String(p.id), now, links.rows ?? [], sprays.rows ?? [], plantings.rows ?? [], labels.rows ?? [], unreadable);
  // al-01a: n is counted by Σήμερα's cut list itself (one rule for both screens). No count before every table has answered: a table still loading is not an empty one.
  const answered = [plantings, parcels, links, sprays, labels].every((q) => q.rows !== null || q.failed);
  const rei = reiByParcel(reiToday((parcels.rows ?? []).filter((p) => !p.deleted_at), now, athensToday(new Date()) ?? '', plantings.rows ?? [], links.rows ?? [], sprays.rows ?? [], labels.rows ?? [], unreadable));
  const cut = cutToday(parcels.rows ?? [], plantings.rows ?? [], links.rows ?? [], sprays.rows ?? [], () => '', now, labels.rows ?? [], rei, unreadable);
  // «Για κοπή: 1 από 2 φυτεύσεις · επόμενη ελεύθερη 13 Δεκ»: only FREE plantings count; a running wait gives the next day; an unknown wait is named, never counted as free
  const archived = new Set((parcels.rows ?? []).filter((x) => x.deleted_at).map((x) => x.id));
  const counted = mine.filter((p) => !archived.has(String(p.parcel_id)));   // hata-188: Σήμερα drops archived fields, so their plantings are in no part of the line (m, next day, unknown count); fields unreadable = empty set, m is never 0 for it. Their rows stay below
  const waits = counted.map(waitOf);
  const next = waits.flatMap((w) => (w.state === 'running' && w.until !== undefined ? [w.until] : [])).sort()[0];
  const unknownCount = waits.filter((w) => w.state === 'unknown').length;
  const sprayUnknown = anyFailed(plantings, links, sprays);   // hata-134: «no sprays yet» is a claim about rows the phone could not read
  const status = [t('ui.crop.status.cut', { n: unreadable ? t('value.unknown') : formatQty(cropCutCount(cut, String(crop.id))), m: formatQty(counted.length) }),   // hata-134: unreadable tables = no count at all, never «0»
    next === undefined ? '' : t('ui.crop.status.next', { d: formatDate(athensDayOfInstant(next)) }),
    unknownCount === 0 ? '' : t('ui.crop.status.unknown', { n: formatQty(unknownCount) })].filter((x) => x !== '').join(' · ');
  return (
    <section class="detail" data-testid="crop-detail">
      <BackBar onBack={onBack} testId="detail-back" />
      <header class="crop-detail-hero">
        <div class="crop-detail-art"><CropIcon slug={text(crop.slug)} /></div>
        <div class="crop-detail-name">
          <h1 class="ds-title" tabIndex={-1}>{nameOf(crop)}</h1>
          {typeof crop.latin === 'string' && crop.latin !== '' && <p class="latin" lang="la">{crop.latin}</p>}
        </div>
      </header>
      {counted.length > 0 && answered && <p class="crop-status" data-testid="crop-status">{status}</p>}
      <CropPlantings slug={text(crop.slug)} mine={mine} plantings={plantings.rows ?? []} parcels={parcels.rows ?? []} demo={demo} waitOf={waitOf} reiOf={rei} onEdit={onEdit} />
      <h2>{t('detail.lastspray')}</h2>
      {sprayUnknown && <p class="muted" data-testid="detail-spray-unknown">{t('value.unknown')}</p>}
      {!sprayUnknown && !last && <p class="muted" data-testid="detail-nospray">{t('spray.empty')}</p>}
      {!sprayUnknown && last && (
        <div class="card" data-testid="detail-lastspray">{nameOf(products.rows?.find((p) => p.id === last.product_id) ?? {})}
          <small>{formatDateTime(text(last.sprayed_at))}</small>
          {waitLine(last, 'phi_days') ? <small>{waitLine(last, 'phi_days')}</small> : <small>{t('spray.phi.unknown')}</small>}
          {waitLine(last, 'rei_hours') && <small>{waitLine(last, 'rei_hours')}</small>}
        </div>
      )}
      <details class="card crop-planting" data-testid="crop-history">
        <summary>{t('ui.crop.history')}</summary>
        <CropPace crop={crop} plantings={plantings.rows ?? []} harvests={harvests.rows ?? []} />
        <SeedCard crop={crop} plantings={mine} parcels={parcels.rows ?? []} />
        <YearCompare cropId={String(crop.id)} plantings={plantings.rows ?? []} harvests={harvests.rows ?? []} />
      </details>
      <button type="button" class="row" data-testid="crop-tips-open" onClick={() => setShowTips(true)}><span class="crop-row-label"><Icon name="bulb" /><span>{t('ui.crop.tips')}</span></span><span aria-hidden="true" class="chev" /></button>
      <button type="button" class="row" data-testid="crop-guide-open" onClick={() => setShowGuide(true)}><span class="crop-row-label"><Icon name="info" /><span>{t('ui.guide.open')}</span></span><span aria-hidden="true" class="chev" /></button>
      {showGuide && <CropGuide crop={crop} onClose={() => setShowGuide(false)} />}
      {showTips && <CropTips slug={text(crop.slug)} onClose={() => setShowTips(false)} />}
    </section>
  );
}
