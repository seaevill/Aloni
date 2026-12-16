import { useMemo, useState } from 'preact/hooks';
import { SheetActions } from './ds';
import { known } from '@aloni/rules-core';
import { dataVersion, db, activeFarm } from '../db';
import { t } from '../i18n';
import { bindFormulation, formatDose } from '../i18n/format';
import { DOSE_UNITS, readUse, statusOf } from '../labels/label-use';
import { athensToday } from '../plantings/planting';
import { putMany } from '../repo';
import { buildJob } from '../spray/plan';
import { chipOf, jobDays, type DayChip } from '../spray/job-days';
import { useSubmit } from './useSubmit';
import { SaveFailed } from './SaveFailed';
import type { Row } from '../db/schema';
import { FLAG_KEYS } from './SprayForm';
import { Lines, badgeText } from './LabelUses';
import { UNIT_KEYS } from './LabelUseForm';
import { nameOf } from './screens';
import { anyFailed, useRows } from './useRows';
import { ReiLines } from './ReiLines';
import { reiForPlantings, reiToday } from '../summary/rei';
import { instantOf } from '../spray/time';
import { missingKeys, missingMessage } from './missing';
import { useFormMode } from './useFormMode';
import { BackBar } from './BackBar';

const DAY_CHIPS = ['today', 'tomorrow', 'after'] as const;
const DAY_KEYS = { today: 'job.day.today', tomorrow: 'job.day.tomorrow', after: 'job.day.after' } as const;

/** The owner plans a spray for a worker: plantings, product (and its label use), dose, unit, worker, day. Saved as a PLANNED job the worker sees; the worker cannot change any of it. */
export function JobForm({ onDone, startDay }: { onDone: (saved: boolean) => void; startDay?: string }) {
  useFormMode(true);
  const { busy, failed: refused, submit } = useSubmit(true);
  const plantings = useRows('plantings'); const crops = useRows('crops'); const parcels = useRows('parcels'); const products = useRows('products'); const labels = useRows('label_uses'); const workers = useRows('workers'); const links = useRows('job_plantings'); const sprays = useRows('job_spray');
  const live = (q: { rows: Row[] | null }) => q.rows?.filter((r) => !r.deleted_at) ?? [];
  const [sel, setSel] = useState<string[]>([]); const [productId, setProductId] = useState(''); const [workerId, setWorkerId] = useState('');
  const [dose, setDose] = useState(''); const [unit, setUnit] = useState<(typeof DOSE_UNITS)[number] | undefined>(undefined);
  const today = athensToday(new Date()); const days = useMemo(() => jobDays(new Date()), [today]);   // ev-64: the chip days are worked out once per Athens day, never frozen past midnight
  const [day, setDay] = useState(startDay ?? today ?? ''); const [failed, setFailed] = useState(false);
  const [other, setOther] = useState(chipOf(day, days) === 'other');
  const chip: DayChip = other ? 'other' : chipOf(day, days);
  const chosen = live(plantings).filter((p) => sel.includes(p.id));
  // lp-11: the same re-entry lines as Σήμερα (one lock, one component), only for the fields of the chosen plantings. Display only: nothing below depends on it, the job is never blocked.
  const reiLines = reiForPlantings(reiToday(live(parcels), instantOf(new Date()) ?? '', today ?? '', plantings.rows ?? [], links.rows ?? [], sprays.rows ?? [], labels.rows ?? [], anyFailed(crops, plantings, links, sprays, labels) || parcels.failed), chosen);
  const label = productId && chosen.length ? live(labels).find((l) => l.product_id === productId && l.crop_id === chosen[0]?.crop_id) : undefined;
  const r = buildJob({ plantingIds: sel, productId, workerId, dose, doseUnit: unit, plannedFor: day }, { label, plantings: chosen }, activeFarm.value, new Date().toISOString(), { job: crypto.randomUUID(), plantingLinks: sel.map(() => crypto.randomUUID()) });
  const plantingName = (p: Row) => t('spray.planting', { crop: nameOf(crops.rows?.find((c) => c.id === p.crop_id) ?? {}), parcel: String(parcels.rows?.find((x) => x.id === p.parcel_id)?.name ?? '') });
  const offer = (_l: Row | undefined) => undefined;   // nothing is filled in for the owner (T6)
  const lu = label ? readUse(label) : undefined;
  const labelDose = lu && lu.dose.known ? { min: formatDose(known(lu.dose.value.min)), max: formatDose(known(lu.dose.value.max)), single: lu.dose.value.kind === 'single', unit: lu.dose.value.unit } : undefined;
  const save = async () => {
    if (!r.ok) { setFailed(true); return; }
    await putMany(db, [{ table: 'jobs', row: r.job, op: 'insert' }, ...r.jobPlantings.map((row) => ({ table: 'job_plantings', row, op: 'insert' as const }))]);
    dataVersion.value++; onDone(true);
  };
  const missing = r.ok ? [] : missingKeys(r.errors, ['plantings', 'product', 'worker', 'plannedFor', 'dose', 'doseUnit']);
  const toggle = (id: string) => setSel(sel.includes(id) ? sel.filter((x) => x !== id) : [...sel, id]);
  const needs = live(plantings).length === 0 || live(products).length === 0 || live(workers).length === 0;
  return (
    <section>
      <BackBar onBack={() => onDone(false)} />
      <h1>{t('job.add')}</h1>
      {needs && <p class="msg error" role="alert" data-testid="job-needs">{t('spray.needs')}</p>}
      <h2>{t('job.plantings')}</h2>
      <div class="seg two">{live(plantings).map((p) => <button key={p.id} aria-pressed={sel.includes(p.id)} onClick={() => toggle(p.id)}>{plantingName(p)}</button>)}</div>
      <ReiLines lines={reiLines} say={t} id="job-rei" lineId="job-rei-line" />
      <h2>{t('spray.product')}</h2>
      <div class="seg two">{live(products).map((p) => <button key={p.id} aria-pressed={productId === p.id} onClick={() => { setProductId(p.id); offer(chosen.length ? live(labels).find((l) => l.product_id === p.id && l.crop_id === chosen[0]?.crop_id) : undefined); }}>{bindFormulation(nameOf(p))}</button>)}</div>
      {productId && chosen.length > 0 && (
        <div class="card" data-testid="job-label"><strong>{t('spray.label.title')}</strong>
          {label ? <><span class={`badge ${statusOf(label)}`}>{badgeText(label, statusOf(label))}</span><Lines row={label} /></> : <span class="badge blocked">{t(FLAG_KEYS.label_none)}</span>}
        </div>
      )}
      <h2>{t('job.worker')}</h2>
      <div class="seg two">{live(workers).map((w) => <button key={w.id} aria-pressed={workerId === w.id} onClick={() => setWorkerId(w.id)}>{String(w.name)}</button>)}</div>
      <h2>{t('job.date')}</h2>
      <div class="seg days" data-testid="job-days">
        {days && DAY_CHIPS.map((k) => <button key={k} data-testid={'job-day-' + k} aria-pressed={chip === k} onClick={() => { setOther(false); setDay(days[k]); }}>{t(DAY_KEYS[k])}</button>)}
        <button data-testid="job-day-other" aria-pressed={chip === 'other'} onClick={() => setOther(true)}>{t('job.day.other')}</button>
      </div>
      {chip === 'other' && <label class="field">{t('job.date')}<input class="input" type="date" value={day} onInput={(e) => setDay((e.target as HTMLInputElement).value)} /></label>}
      {labelDose && <p class="muted" data-testid="job-label-dose">{labelDose.single ? t('spray.label.dose', { v: labelDose.min, unit: t(UNIT_KEYS[labelDose.unit]) }) : t('spray.label.range', { a: labelDose.min, b: labelDose.max, unit: t(UNIT_KEYS[labelDose.unit]) })}</p>}
      {labelDose?.single && label && statusOf(label) === 'signed' && <button class="btn secondary" data-testid="job-dose-same" onClick={() => { setDose(labelDose.min); setUnit(labelDose.unit); }}>{t('spray.label.same')}</button>}
      <label class="field">{t('job.dose')}<input class="input" value={dose} inputMode="decimal" autoComplete="off" data-testid="job-dose" onInput={(e) => setDose((e.target as HTMLInputElement).value)} /></label>
      <h2>{t('spray.unit')}</h2>
      <div class="seg two">{DOSE_UNITS.map((u) => <button key={u} aria-pressed={unit === u} onClick={() => setUnit(u)}>{t(UNIT_KEYS[u])}</button>)}</div>
      {r.ok && r.flags.length > 0 && <div class="card" data-testid="job-flags">{r.flags.map((f) => <span key={f} class={f === 'label_none' || f === 'label_blocked' ? 'badge blocked' : 'badge warn'}>{t(FLAG_KEYS[f])}</span>)}</div>}
      {failed && !r.ok && r.errors.label && !r.errors.plantings && !r.errors.product && <p class="msg error" role="alert" data-testid="job-nolabel">{t('job.error.nolabel')}</p>}
      {failed && !r.ok && missing.length > 0 && <p class="msg error" role="alert" data-testid="job-error">{missingMessage(missing)}</p>}
      {failed && !r.ok && r.errors.doseUnit && <p class="msg error" role="alert">{t('job.error.unit')}</p>}
      <SaveFailed failed={refused} />
      <SheetActions><button class="btn" data-testid="job-save" onClick={() => void submit(save)} disabled={busy}>{t('job.save')}</button></SheetActions>
      <button class="btn secondary" onClick={() => onDone(false)}>{t('product.cancel')}</button>
    </section>
  );
}
