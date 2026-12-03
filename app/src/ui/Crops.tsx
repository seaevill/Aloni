import { useEffect, useRef, useState } from 'preact/hooks';
import { useBack } from './backstack';
import { activeFarm, loadDemo, realFarmId } from '../db';
import { t } from '../i18n';
import { formatQty } from '../i18n/format';
import { plantingWait } from '../summary/wait';
import { instantOf } from '../spray/time';
import { athensToday } from '../plantings/planting';
import { recentPace } from '../summary/crop-stats';
import type { Row } from '../db/schema';
import { SeasonCalendar } from './SeasonCalendar';
import { CropDetail } from './CropDetail';
import { DemoLoadError, runDemo } from './demoAction';
import { AppBar, Chip, CropIcon, type Tone } from './ds';
import { PlantingForm } from './PlantingForm';
import { cropFromParcelId, openCropId, openSheet, reopenParcelId, tab } from './nav';
import { tabReset } from './backstack';
import { cropsInUse } from '../summary/counts';
import { nameOf, Status } from './screens';
import { EmptyState } from './states';
import { Icon } from './icons/Icon';
import { anyFailed, useRows } from './useRows';
import { matchesRecord, RecordSearch } from './cx/RecordSearch';
import './crops-v2.css';

const text = (v: unknown): string => (typeof v === 'string' ? v : '');

/** Crops in use; a tap opens the crop page with its ONE list of plantings. Adding is only for the real farm. */
export function Crops() {
  const [calendar, setCalendar] = useState(false);
  const [query, setQuery] = useState('');
  const [adding, setAdding] = useState(false); const [editing, setEditing] = useState<Row | undefined>(undefined); const [shownId, setShownId] = useState<string | undefined>(undefined);
  const crops = useRows('crops');
  const plantings = useRows('plantings');
  const parcels = useRows('parcels');
  const links = useRows('job_plantings'); const sprays = useRows('job_spray'); const labels = useRows('label_uses'); const harvests = useRows('job_harvest');
  const liveParcels = parcels.rows?.filter((p) => !p.deleted_at) ?? [];
  const fromParcel = useRef<string | undefined>(undefined);   // the field whose page opened the crop page: Back returns there (hata-37)
  useEffect(() => { fromParcel.current = undefined; }, [tabReset.value]);   // the Φυτά tab tapped again goes to the Φυτά list, not back to the field (runs before useBack's own close below)
  useEffect(() => { if (openCropId.value !== undefined) { fromParcel.current = cropFromParcelId.value; cropFromParcelId.value = undefined; setShownId(openCropId.value); openCropId.value = undefined; } }, [openCropId.value]);   // a planting row on a field's page opened this crop (dv-20)
  const closeCrop = () => {   // Back (in-app or the browser's) from a crop page
    const back = fromParcel.current; fromParcel.current = undefined;
    setShownId(undefined);
    if (back !== undefined) { reopenParcelId.value = back; tab.value = 'parcels'; }
  };
  useBack(calendar || adding || !!editing || !!shownId, () => { setCalendar(false); setAdding(false); setEditing(undefined); closeCrop(); }, adding || !!editing);
  if (calendar) return <SeasonCalendar onBack={() => setCalendar(false)} />;
  if (adding) return <PlantingForm parcels={liveParcels} onDone={() => setAdding(false)} />;
  if (editing) return <PlantingForm parcels={liveParcels} existing={editing} onDone={() => setEditing(undefined)} />;
  const shownCrop = crops.rows?.find((c0) => c0.id === shownId);
  const demo = activeFarm.value !== realFarmId.value;
  const live = plantings.rows?.filter((p) => !p.deleted_at) ?? [];
  const now = instantOf(new Date()) ?? '';
  const canAdd = !demo && liveParcels.length > 0;
  const unreadable = anyFailed(crops, plantings, links, sprays, labels);   // hata-132: a table the phone could not read is not an empty one: the wait is «unknown», never «free» (the same five tables as hata-130)
  const waitOf = (p: Row) => plantingWait(String(p.id), now, links.rows ?? [], sprays.rows ?? [], plantings.rows ?? [], labels.rows ?? [], unreadable);
  const today = athensToday(new Date()) ?? '';
  /** The crates logged in the last 7 days for one crop: only a readable logged number counts; nothing logged = no number at all (never a zero). */
  const cratesOf = (c: Row): number | undefined => recentPace(String(c.id), plantings.rows ?? [], harvests.rows ?? [], today, 7)?.crates;
  /** The names of the fields the crop grows on (live plantings), once each. */
  const fieldsOf = (c: Row): string => [...new Set(live.filter((p) => p.crop_id === c.id).map((p) => parcels.rows?.find((r) => r.id === p.parcel_id)).filter((r): r is Row => r !== undefined && !r.deleted_at).map((r) => String(r.name)))].join(', ');
  /** ONE chip per crop: no planting, an unknown waiting period, a running one, or ready to cut (the worst case wins; unknown is never «ready»). */
  const chipOf = (c: Row): { tone: Tone; key: 'ui.crops.chip.none' | 'ui.crops.chip.unknown' | 'ui.crops.chip.wait' | 'ui.crops.chip.free' | 'ui.crops.chip.planned' } => {
    if (plantings.failed) return { tone: 'unknown', key: 'ui.crops.chip.unknown' };   // hata-134: no plantings read is not «no planting»
    const ws = live.filter((p) => p.crop_id === c.id).map(waitOf);
    if (ws.length === 0) return { tone: 'info', key: 'ui.crops.chip.none' };
    if (ws.some((w) => w.state === 'unknown')) return { tone: 'unknown', key: 'ui.crops.chip.unknown' };
    if (ws.some((w) => w.state === 'running')) return { tone: 'hold', key: 'ui.crops.chip.wait' };
    if (ws.every((w) => w.state === 'planned')) return { tone: 'info', key: 'ui.crops.chip.planned' };      // only planned (not sown yet): not «ready to cut»
    return { tone: 'ready', key: 'ui.crops.chip.free' };
  };
  if (shownCrop) return <CropDetail crop={shownCrop} onBack={closeCrop} onEdit={setEditing} />;
  // Only crops that are really planted are listed (label details for a crop do not make it «grown»); the demo shows its whole list.
  const shown = demo ? crops.rows : crops.rows?.filter((c) => live.some((p) => p.crop_id === c.id));
  const filtered = shown?.filter((r) => matchesRecord(query, nameOf(r)));
  const calendarButton = <button type="button" class="btn secondary" data-testid="season-calendar-open"
    onClick={() => setCalendar(true)}>{t('ui.seasonCalendar.title')}</button>;
  if (!demo && parcels.rows && crops.rows && liveParcels.length === 0) {
    return (
      <section aria-label={t('crops.title')}>
        <AppBar heading={t('ui.tab.crops')} />
        {calendarButton}
        <EmptyState message={t('planting.noParcels')} actionLabel={t('parcel.add')} onAction={() => { tab.value = 'parcels'; }} secondLabel={t('more.loadDemo')} onSecond={() => void runDemo('crops', loadDemo)} />
        <DemoLoadError where="crops" />
      </section>
    );
  }
  return (
    <section aria-label={t('crops.title')}>
      <AppBar heading={t('ui.tab.crops')} aside={crops.rows && plantings.rows ? (
        <button type="button" class="list-count" data-testid="kpi-crops" onClick={() => openSheet('crops', 'all')}>
          <span><small>{t('today.kpi.crops')}</small> <strong>{formatQty(cropsInUse(demo, crops.rows, plantings.rows))}</strong></span>
          <small data-testid="plantings-count">{t('today.counts', { plantings: formatQty(live.length) })}</small>
        </button>
      ) : undefined} />
      {canAdd && live.length > 0 && <button class="btn" data-testid="planting-add" onClick={() => setAdding(true)}>{t('planting.add')}</button>}
      <Status q={{ rows: plantings.failed ? null : shown && shown.length === 0 ? [] : shown ?? null, failed: crops.failed || plantings.failed }} message={t('list.empty')}
        action={canAdd ? { label: t('planting.add'), run: () => setAdding(true) } : undefined} />
      {shown && <div class="season-list-tools">
        {shown.length > 0 && <RecordSearch query={query} onQuery={setQuery} empty={filtered?.length === 0} />}
      </div>}
      {filtered?.map((c) => {
        const chip = chipOf(c);
        const crates = cratesOf(c); const fields = fieldsOf(c);
        return <div class="card crop-card" key={c.id}>
          <button class="row crop-open crop-tile" data-testid="crop-open" onClick={() => setShownId(String(c.id))}>
            <span class="crop-list-tile"><CropIcon slug={text(c.slug)} size="calc(var(--tile) - var(--sp-16))" /></span>
            <span class="crop-tile-name"><strong>{nameOf(c)}</strong><Chip tone={chip.tone}>{t(chip.key)}</Chip>{fields !== '' && <small class="crop-fields" data-testid="crop-fields">{fields}</small>}</span>
            {crates !== undefined && <span class="crop-stat" data-testid="crop-crates7"><span class="sr-only">{t('ui.today.cut7')}</span><span class="crop-stat-num"><Icon name="crate" size="var(--icon-sm)" /><strong>{formatQty(crates)}</strong></span><small>{t('ui.crops.cut7.short')}</small></span>}
            <span aria-hidden="true" class="chev" />
          </button>
        </div>;
      })}
      {shown && <div class="season-list-foot">{calendarButton}</div>}
      {demo && <p class="muted" data-testid="planting-demo-note">{t('planting.demoActive')}</p>}
    </section>
  );
}
