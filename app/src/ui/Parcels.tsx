import { ParcelSketch } from './ParcelSketch';
import { useEffect, useState } from 'preact/hooks';
import { useSubmit } from './useSubmit';
import { SaveFailed } from './SaveFailed';
import { openParcelForm, openSheet, reopenParcelId } from './nav';
import { useBack } from './backstack';
import { activeFarm, dataVersion, db, realFarmId } from '../db';
import { t } from '../i18n';
import { formatArea, formatQty } from '../i18n/format';
import { archived, restored } from '../parcels/parcel';
import { put } from '../repo';
import { Analyses } from './Analyses';
import { parcelFreeCount, parcelWait } from '../summary/wait';
import { instantOf } from '../spray/time';
import { athensToday } from '../plantings/planting';
import { reiByParcel, reiToday } from '../summary/rei';
import { reiWhen } from './ReiLines';
import { waitLine } from './waitLine';
import { EditTrail } from './EditTrail';
import { ParcelForm } from './ParcelForm';
import { ParcelDetail } from './ParcelDetail';
import { UnsyncedMark } from './states';
import { showUndo } from './Toast';
import type { Row } from '../db/schema';
import { anyFailed, useRows } from './useRows';
import { matchesRecord, RecordSearch } from './cx/RecordSearch';
import { nameOf, Status } from './screens';
import type { I18nKey } from '../i18n';
import { AppBar, Chip } from './ds';

export function Parcels() {
  const [query, setQuery] = useState('');
  const demo = activeFarm.value !== realFarmId.value;
  const [adding, setAdding] = useState(false);
  const [analysing, setAnalysing] = useState<Row | undefined>(undefined);
  const [editing, setEditing] = useState<Row | undefined>(undefined);
  const [shownId, setShownId] = useState<string | undefined>(undefined);
  const q = useRows('parcels');
  const { busy, failed, submit } = useSubmit(true);   // hata-143e: a refused archive says so
  const [tried, setTried] = useState('');
  const plantings = useRows('plantings'); const crops = useRows('crops'); const links = useRows('job_plantings'); const sprays = useRows('job_spray'); const labels = useRows('label_uses');
  useBack(adding || !!analysing || !!editing || !!shownId, () => { setAdding(false); setAnalysing(undefined); setEditing(undefined); setShownId(undefined); }, adding || !!editing);
  useEffect(() => { if (reopenParcelId.value !== undefined) { setShownId(reopenParcelId.value); reopenParcelId.value = undefined; } }, [reopenParcelId.value]);   // Back from a crop page that was opened from this field's page (hata-37)
  useEffect(() => { if (openParcelForm.value) { openParcelForm.value = false; setAdding(true); } }, [openParcelForm.value]);
  if (adding) return <ParcelForm onDone={() => setAdding(false)} />;
  if (editing) return <ParcelForm existing={editing} onDone={() => setEditing(undefined)} />;
  const shown = q.rows?.find((r) => r.id === shownId);   // read fresh from the rows: an edit shows at once
  if (shown && !editing && !analysing) return <ParcelDetail parcel={shown} readOnly={demo} onBack={() => setShownId(undefined)} onEdit={() => setEditing(shown)} onAnalyses={() => setAnalysing(shown)} />;
  if (analysing) return <Analyses parcel={analysing} readOnly={demo} onBack={() => setAnalysing(undefined)} />;
  const live = q.rows?.filter((r) => !r.deleted_at) ?? [];
  const filtered = live.filter((r) => matchesRecord(query, String(r.name)));
  const nowIso = instantOf(new Date()) ?? '';
  const unreadable = anyFailed(crops, plantings, links, sprays, labels);   // hata-132: a table the phone could not read is not an empty one: the wait is «unknown», never «free» (the same five tables as hata-130)
  const freeOf = (r: Row) => parcelFreeCount(String(r.id), nowIso, plantings.rows ?? [], links.rows ?? [], sprays.rows ?? [], labels.rows ?? [], unreadable);
  /** fields where every plantable planting is free to cut: the same count as the header line «Χωρίς αναμονή: N» */
  const freeParcels = live.filter((r) => { const f = freeOf(r); return f.total > 0 && f.free === f.total; }).length;
  const reiOf = reiByParcel(reiToday(live, nowIso, athensToday(new Date()) ?? '', plantings.rows ?? [], links.rows ?? [], sprays.rows ?? [], labels.rows ?? [], unreadable || q.failed));   // hata-189: a row on a field with a re-entry line says that line, never «free» (hata-50)
  const archive = (r: Row) => { setTried(String(r.id)); return submit(async () => {
    await put(db, 'parcels', archived(r, new Date().toISOString()));
    dataVersion.value++;
    showUndo(t('parcel.archived'), async () => { await put(db, 'parcels', restored(r, new Date().toISOString())); dataVersion.value++; });
  }); };
  return (
    <section>
      <AppBar heading={t('parcels.title')} aside={q.rows ? (
        <button type="button" class="list-count" data-testid="kpi-parcels" onClick={() => openSheet('parcels', 'all')}>
          <span><small>{t('today.kpi.parcels')}</small> <strong>{formatQty(live.length)}</strong></span>
          <small data-testid="parcels-free">{t('ui.parcels.free', { n: unreadable ? t('value.unknown') : formatQty(freeParcels) })}</small>
        </button>
      ) : undefined} />
      {demo ? <p class="muted" data-testid="parcel-demo-note">{t('parcel.demoActive')}</p> : live.length > 0 && <button class="btn" data-testid="parcel-add" onClick={() => setAdding(true)}>{t('parcel.add')}</button>}
      <Status q={{ ...q, rows: q.rows && live.length === 0 ? [] : q.rows }} message={t('list.empty')} action={demo ? undefined : { label: t('parcel.add'), run: () => setAdding(true) }} />
      {live.length > 0 && <RecordSearch query={query} onQuery={setQuery} empty={filtered.length === 0} />}
      {filtered.map((r) => {
        const wait = parcelWait(String(r.id), nowIso, plantings.rows ?? [], links.rows ?? [], sprays.rows ?? [], labels.rows ?? [], unreadable);
        const rei = reiOf.get(String(r.id));
        const short = SHORT[wait.state];
        const fc = freeOf(r);
        const mixed = fc.free > 0 && fc.free < fc.total;     // «1 από 2 ελεύθερες»: some plantings are free, the field as a whole still waits (its tone and the line below say how)
        const chipText = mixed ? t('detail.cut.mixed', { n: formatQty(fc.free), m: formatQty(fc.total) }) : t(short.key);
        const cropLine = cropLineOf(String(r.id), plantings.rows ?? [], crops.rows ?? []);
        return <div class="card" key={r.id}>
          <button class="row parcel-card-open" data-testid="parcel-open" data-wait={wait.state} onClick={() => setShownId(String(r.id))}>
            <ParcelSketch boundary={r.boundary} sample={demo ? r.sketch : undefined} decorative />
            <span class="parcel-card-text"><strong>{String(r.name)}</strong>{typeof r.area_str !== 'undefined' && <small>{formatArea(r.area_str as number | string)}</small>}{cropLine !== '' && <small data-testid="parcel-crops">{cropLine}</small>}<span class="parcel-sketch-state" data-testid="parcel-sketch-status"><Chip tone={short.tone}>{chipText}</Chip></span></span>
            <span aria-hidden="true" class="chev" />
          </button>
          <small data-testid="parcel-wait">{waitLine(wait, rei && reiWhen(rei, t))}</small>
          <UnsyncedMark id={r.id} />
          {!demo && <button class="btn quiet" data-testid="parcel-archive" disabled={busy} onClick={() => void archive(r)}>{t('parcel.archive')}</button>}
          {tried === String(r.id) && <SaveFailed failed={failed} />}
        </div>;
      })}
    </section>
  );
}

/** the short state of a field on its sketch tile (the full sentence is on the row below): the same three words the crop chips use */
const SHORT = {
  free: { tone: 'ready', key: 'ui.crops.chip.free' },
  running: { tone: 'hold', key: 'ui.crops.chip.wait' },
  unknown: { tone: 'unknown', key: 'ui.crops.chip.unknown' },
  planned: { tone: 'info', key: 'ui.crops.chip.planned' },
} as const satisfies Record<string, { tone: 'ready' | 'hold' | 'unknown' | 'info'; key: I18nKey }>;

/** the names of the crops still on a field (unfinished plantings), once each: the card then says what grows there without opening it */
function cropLineOf(parcelId: string, plantings: readonly Row[], crops: readonly Row[]): string {
  const names = plantings.filter((p) => p.parcel_id === parcelId && !p.deleted_at && p.status !== 'finished').map((p) => nameOf(crops.find((c) => c.id === p.crop_id) ?? {})).filter((n) => n !== '');
  return [...new Set(names)].join(', ');
}
