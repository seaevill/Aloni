import { formatDate, formatDateTime, t } from '../i18n';
import { formatQty } from '../i18n/format';
import { athensToday } from '../plantings/planting';
import { instantOf } from '../spray/time';
import { earliestCutIfSprayedAt, jobWeather, skipLabelKey } from '../summary/job-facts';
import { daysLate, jobDetail } from '../summary/jobs';
import type { Day } from '../weather/strip';
import { Chip } from './ds/Chip';
import { DetailSheet, SheetFact } from './ds/DetailSheet';
import { ListRow } from './ds/Surfaces';
import { Icon } from './icons/Icon';
import { nameOf } from './screens';
import { openSheetFrom } from './nav';
import { registerSheet, type SheetProps } from './sheets';
import { useRows } from './useRows';
import { kindTitle } from './jobkind';
import { UNIT_KEYS } from './LabelUseForm';
import { useWeather } from './useWeather';

// Εργασίες → a job opens here: the day (and «late»), the crop · field it covers, the product, who it was given to, the spray record made for it and the harvests logged on the same plantings since the planned day.
// Read-only. Unknown is written with its reason (a missing day, worker or record is never blank and never 0).
// ar-20: also WHY it is late (the reason the worker recorded, or that none was written), HOW it was to be done (product, dose, note, as stored), the stored weather of its day next to today's, and, from a SIGNED label only,
// the earliest cut if it were sprayed now. The app shows facts here; whether the delay harms the soil or the spraying is the agronomist's call, and the sheet says so (CLAUDE.md safety rules 1-3).
const DASH = '—';
const speed = (v: number | undefined): string => (v === undefined ? DASH : t('wx.kmh', { v: formatQty(v) }));
const rainMm = (v: number | undefined): string => (v === undefined ? DASH : t('wx.rain', { mm: formatQty(v) }));
/** Wind, gust and rain of one stored day, each «—» when it is not stored; nothing at all when the day is not stored. */
const dayLine = (d: Day | undefined): string | undefined => (d === undefined || (d.wind === undefined && d.gust === undefined && d.rain === undefined) ? undefined : t('ui.job.wx.line', { wind: speed(d.wind), gust: speed(d.gust), rain: rainMm(d.rain) }));
const unitName = (u: string): string => (Object.hasOwn(UNIT_KEYS, u) ? t(UNIT_KEYS[u as keyof typeof UNIT_KEYS]) : u);

function JobDetailSheet({ id, close }: SheetProps) {
  const jobs = useRows('jobs'); const links = useRows('job_plantings'); const plantings = useRows('plantings'); const crops = useRows('crops'); const parcels = useRows('parcels');
  const products = useRows('products'); const labels = useRows('label_uses'); const weather = useWeather(); const workers = useRows('workers'); const sprays = useRows('job_spray'); const harvests = useRows('job_harvest');
  if (!jobs.rows) return null;
  const d = jobDetail(id, { jobs: jobs.rows, links: links.rows ?? [], plantings: plantings.rows ?? [], sprays: sprays.rows ?? [], harvests: harvests.rows ?? [] }, athensToday(new Date()) ?? '');
  if (!d) return <DetailSheet heading={t('ui.sheet.notfound.head')} onClose={close} testid="sheet-notfound"><p class="ds-muted">{t('ui.sheet.notfound.body')}</p></DetailSheet>;
  const lateDays = d.late && d.plannedFor !== undefined ? daysLate(d.plannedFor, athensToday(new Date()) ?? '') : undefined;
  const crop = (cid: string) => nameOf((crops.rows ?? []).find((c) => c.id === cid) ?? {});
  const parcel = (pid: string) => nameOf((parcels.rows ?? []).find((p) => p.id === pid) ?? {});
  const product = nameOf((products.rows ?? []).find((p) => p.id === d.productId) ?? {});
  const worker = nameOf((workers.rows ?? []).find((w) => w.id === d.workerId) ?? {});
  const today = athensToday(new Date()) ?? '';
  const spray = d.kind === 'spray';
  const reasonKey = d.status === 'skipped' ? skipLabelKey(d.skipReason) : undefined;
  const dose = d.doseStr === undefined ? undefined : [d.doseStr.split('.').join(','), d.doseUnit === undefined ? '' : unitName(d.doseUnit)].filter((x) => x !== '').join(' ');
  const cutAt = spray && d.status === 'planned' ? earliestCutIfSprayedAt(d.productId, d.plantings.map((p) => p.cropId), labels.rows ?? [], instantOf(new Date()) ?? '') : undefined;
  const wx = jobWeather(d.plantings.map((p) => p.parcelId).filter((x) => x !== ''), d.plannedFor, today, weather);
  const compare = d.plannedFor !== undefined && d.plannedFor !== today;
  const plannedName = [t('ui.job.wx.planned'), d.plannedFor === undefined ? '' : formatDate(d.plannedFor)].filter((x) => x !== '').join(' · ');
  return (
    <DetailSheet heading={kindTitle(d) ?? (product || t('ui.unknown'))} icon={<Icon name="calendar" />} onClose={close} testid="sheet-job">
      {d.late && <Chip tone="blocked">{t('jobs.group.overdue')}</Chip>}
      {lateDays !== undefined && <p class="ds-muted" data-testid="job-late-days">{t('ui.job.late', { n: lateDays })}</p>}
      <SheetFact name={t('ui.job.type')} value={kindTitle(d) ?? t('ui.job.kind.spray')} />
      <SheetFact name={t('ui.job.day')} value={d.plannedFor === undefined ? undefined : formatDate(d.plannedFor)} unknown={t('ui.jobs.day.none')} />
      <SheetFact name={t('ui.job.worker')} value={worker || undefined} unknown={t('ui.jobs.worker.none')} />
      {d.status !== 'done' && <div data-testid="job-why"><SheetFact name={t('ui.job.why')} value={reasonKey === undefined ? undefined : t(reasonKey)} unknown={t('ui.job.why.none')} /></div>}
      <h3>{t('ui.job.plantings')}</h3>
      {d.plantings.length === 0 && <p class="ds-muted" data-testid="job-plantings-none">{t('ui.jobs.where.none')}</p>}
      {d.plantings.map((p) => <ListRow key={p.id} heading={crop(p.cropId) || t('ui.unknown')} meta={parcel(p.parcelId) || t('ui.unknown')} onClick={() => openSheetFrom('planting', p.id, { kind: 'job', id })} />)}   {/* hata-47: a row you can tap opens the planting sheet; Close returns to this job */}
      <h3>{t('ui.job.how')}</h3>
      {spray && <SheetFact name={t('ui.job.product')} value={product || undefined} unknown={t('ui.unknown')} />}
      {spray && <div data-testid="job-dose"><SheetFact name={t('ui.spray.dose')} value={dose} unknown={t('ui.spray.dose.none')} /></div>}
      <div data-testid="job-note"><SheetFact name={t('ui.job.note')} value={d.note} unknown={t('ui.job.note.none')} /></div>
      <h3>{t('ui.job.wx')}</h3>
      <div data-testid="job-wx">
        {wx.length === 0 && <p class="ds-muted">{t('ui.job.wx.noparcel')}</p>}
        {wx.map((x) => (
          <div key={x.parcelId}>
            {wx.length > 1 && <p><strong>{parcel(x.parcelId) || t('ui.unknown')}</strong></p>}
            {compare && <SheetFact name={plannedName} value={dayLine(x.planned)} unknown={t('ui.job.wx.none')} />}
            <SheetFact name={t('ui.job.wx.today')} value={dayLine(x.today)} unknown={t('ui.job.wx.none')} />
          </div>
        ))}
      </div>
      {spray && d.status === 'planned' && <div data-testid="job-cut"><SheetFact name={t('ui.job.cut')} value={cutAt === undefined ? undefined : formatDateTime(cutAt)} unknown={t('ui.job.cut.unknown')} /></div>}
      {spray && <p class="ds-muted" data-testid="job-ask-spray">{t('ui.job.ask.spray')}</p>}
      <p class="ds-muted" data-testid="job-ask">{t('ui.job.ask')}</p>
      <h3>{t('ui.job.spray')}</h3>
      {d.spray ? <ListRow heading={formatDateTime(d.spray.at)} meta={t('ui.job.spray.made')} testid="job-spray" /> : <p class="ds-muted" data-testid="job-spray-none">{t('ui.job.spray.none')}</p>}
      <h3>{t('ui.job.harvests')}</h3>
      {d.harvests.length === 0 && <p class="ds-muted" data-testid="job-harvests-none">{t('ui.job.harvests.none')}</p>}
      {d.harvests.map((h) => <ListRow key={h.id} heading={formatDateTime(h.at)} meta={h.crates === undefined ? t('ui.job.crates.unknown') : t('ui.job.crates', { n: formatQty(h.crates) })} testid="job-harvest" />)}
    </DetailSheet>
  );
}
registerSheet('job', JobDetailSheet);
