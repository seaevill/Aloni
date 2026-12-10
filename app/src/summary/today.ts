import { addDecimal, parseDecimal, parseWhole, type Decimal } from '@aloni/rules-core';
import type { Row } from '../db/schema';
import { isDispatch } from '../stock/destination-words';
import { effectiveSprays } from '../spray/spray';

// «Who did what today» for the owner: the sprayings finished today (by whom), the crates cut today (exact sum, as typed), and the jobs that were planned for an earlier day and are still open.
// Information only: nothing here decides or warns. «Today» is the Athens calendar day.
const ATHENS_DAY = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Athens', year: 'numeric', month: '2-digit', day: '2-digit' });
export const dayOf = (iso: unknown): string => { if (typeof iso !== 'string') return ''; const ms = Date.parse(iso); return Number.isNaN(ms) ? '' : ATHENS_DAY.format(new Date(ms)); };

export interface DoneLine { sprayId: string; worker: string; product: string; at: string }
export interface TodaySummary { done: DoneLine[]; crates: string; harvests: number; overdue: Row[] }

export function todaySummary(today: string, sprays: readonly Row[], harvests: readonly Row[], jobs: readonly Row[], workerName: (id: unknown) => string, productName: (id: unknown) => string): TodaySummary {
  const done = effectiveSprays([...sprays]).filter((s) => dayOf(s.sprayed_at) === today)
    .map((s) => ({ sprayId: String(s.id), worker: workerName(s.applicator_id), product: productName(s.product_id), at: String(s.sprayed_at) }))
    .sort((a, b) => a.at.localeCompare(b.at));
  const cut = harvests.filter((h) => !h.deleted_at && dayOf(h.harvested_at) === today);
  let sum = '0' as Decimal | string;
  for (const h of cut) { const q = parseDecimal(String(h.crates_str ?? '')); if (q.known) sum = addDecimal(sum as Decimal, q.value); }
  const overdue = jobs.filter((j) => !j.deleted_at && j.status === 'planned' && typeof j.planned_for === 'string' && j.planned_for < today);
  return { done, crates: String(sum), harvests: cut.length, overdue };
}

/** THE window of every «cut in N days» number (hata-78): the last `days` Athens calendar days, today included, as day keys (`first`..`last`, both inclusive). Nothing else may count days in its own way (no rolling 24×N hours). `undefined` = `nowIso` is not a time. */
export function athensWindow(nowIso: string, days: number): { first: string; last: string } | undefined {
  const last = dayOf(nowIso);
  if (last === '') return undefined;
  return { first: dayOf(new Date(Date.parse(`${last}T12:00:00Z`) - (days - 1) * 86_400_000).toISOString()), last };
}
/** Is this instant on one of the window's Athens days? An instant nobody can read is outside. */
export const inWindow = (iso: unknown, w: { first: string; last: string } | undefined): boolean => { const d = dayOf(iso); return w !== undefined && d !== '' && d >= w.first && d <= w.last; };

/** hata-81: a harvest with a readable crate count but a time nobody can read. It belongs to no day, so every «in N days» number leaves it out; this is how the screens SAY so (a count when it is above 0, nothing when 0, never a 0 of crates). */
export const lacksTime = (h: Row): boolean => !h.deleted_at && dayOf(h.harvested_at) === '' && parseWhole<'Crates'>(typeof h.crates_str === 'string' ? h.crates_str : '').known;
export const noTimeCount = (harvests: readonly Row[]): number => harvests.filter(lacksTime).length;

/** Whole crates LOGGED per Athens day for the last `days` days up to `nowIso`, oldest first. A day with no readable log is `null` (a gap), never 0: nobody logged it. A logged «0» stays 0. */
export function cratesPerDay(harvests: readonly Row[], nowIso: string, days: number): Array<number | null> {
  const base = Date.parse(`${dayOf(nowIso)}T12:00:00Z`);
  if (Number.isNaN(base)) return [];
  const keys = Array.from({ length: days }, (_, i) => new Date(base - (days - 1 - i) * 86_400_000).toISOString().slice(0, 10));
  const sums = new Map<string, number>();
  for (const h of harvests) {
    const n = parseWhole<'Crates'>(typeof h.crates_str === 'string' ? h.crates_str : '');
    const key = dayOf(h.harvested_at);
    if (h.deleted_at || !n.known || key === '') continue;      // op-3c: a deleted harvest row is out here too, like in every other crate count
    const before = sums.get(key);
    if (before === undefined) sums.set(key, n.value); else sums.set(key, before + n.value);
  }
  return keys.map((k) => sums.get(k) ?? null);
}

/** The latest logged harvest of one planting: when, and the whole crates it says (`undefined` when the count is not readable). Nothing logged for the planting = `undefined`; the screen then shows no line, it never invents one. */
export function lastHarvestOf(plantingId: string, harvests: readonly Row[]): { at: string; crates: number | undefined } | undefined {
  let best: Row | undefined;
  for (const h of harvests) {
    if (h.deleted_at || h.planting_id !== plantingId || dayOf(h.harvested_at) === '') continue;
    if (best === undefined || String(h.harvested_at) > String(best.harvested_at)) best = h;
  }
  if (best === undefined) return undefined;
  const n = parseWhole<'Crates'>(typeof best.crates_str === 'string' ? best.crates_str : '');
  return { at: String(best.harvested_at), crates: n.known ? n.value : undefined };
}

/** The exact crates logged in the window, or `undefined` when nothing readable was logged in it (the screen then says «άγνωστο», not 0). */
export function cratesLogged(harvests: readonly Row[], nowIso: string, days: number): number | undefined {
  const known = cratesPerDay(harvests, nowIso, days).filter((v): v is number => v !== null);
  return known.length === 0 ? undefined : known.reduce((a, b) => a + b);
}

export interface DoneRecord {
  kind: 'spray' | 'harvest'; id: string; at: string;
  cropId: string; parcelId: string;
  worker: string; product: string; productId: string;
  /** exact crates as typed; undefined = not readable (the screen writes why) */ crates: string | undefined;
  /** only what the record itself says; no `destination` on the record = unknown (old record) */ destination: 'store' | 'dispatch' | undefined;
}

/** The jobs closed today that have NO record of their own today: a closed job and its spray or harvest record are one event, and the record row is the one that says what was done. A spray and a harvest are two records, so both stay. */
export function jobsWithoutRecord(doneJobs: readonly Row[], sprays: readonly Row[], harvests: readonly Row[], today: string): Row[] {
  const withRecord = new Set<string>();
  for (const s of effectiveSprays([...sprays])) if (dayOf(s.sprayed_at) === today && typeof s.job_id === 'string') withRecord.add(s.job_id);
  for (const h of harvests) if (!h.deleted_at && dayOf(h.harvested_at) === today && typeof h.job_id === 'string') withRecord.add(h.job_id);
  return doneJobs.filter((j) => !withRecord.has(String(j.id)));
}

const destinationOf = (h: Row, phoneDest: Readonly<Record<string, { d?: unknown }>>): 'store' | 'dispatch' | undefined => {
  const word = (v: unknown): 'store' | 'dispatch' | undefined => (v === 'store' ? 'store' : isDispatch(v) ? 'dispatch' : undefined);
  return word(h.destination) ?? word(Object.prototype.hasOwnProperty.call(phoneDest, String(h.id)) ? phoneDest[String(h.id)]?.d : undefined);
};

/** Every record made today (Athens day), sprays and harvests together, oldest first: what it was, where, and (spray) the product or (harvest) the crates and where they went. Information only. */
export function doneRecords(
  today: string, sprays: readonly Row[], harvests: readonly Row[], jobs: readonly Row[], links: readonly Row[], plantings: readonly Row[],
  workerName: (id: unknown) => string, productName: (id: unknown) => string,
  /** this phone's own answers (harvest id → where it went), saved by the harvest form while the server column is not yet confirmed; the row's own field wins */
  phoneDest: Readonly<Record<string, { d?: unknown }>> = {},
): DoneRecord[] {
  const out: DoneRecord[] = [];
  const planting = (id: unknown): Row | undefined => plantings.find((p) => p.id === id);
  for (const s of effectiveSprays([...sprays]).filter((x) => dayOf(x.sprayed_at) === today)) {
    const link = links.find((l) => l.job_id === s.job_id); const p = planting(link?.planting_id);
    out.push({ kind: 'spray', id: String(s.id), at: String(s.sprayed_at), cropId: String(p?.crop_id ?? ''), parcelId: String(p?.parcel_id ?? ''), worker: workerName(s.applicator_id), product: productName(s.product_id), productId: String(s.product_id ?? ''), crates: undefined, destination: undefined });
  }
  for (const h of harvests.filter((x) => !x.deleted_at && dayOf(x.harvested_at) === today)) {
    const p = planting(h.planting_id); const n = parseWhole<'Crates'>(typeof h.crates_str === 'string' ? h.crates_str : '');
    const job = jobs.find((j) => j.id === h.job_id);
    out.push({ kind: 'harvest', id: String(h.id), at: String(h.harvested_at), cropId: String(p?.crop_id ?? ''), parcelId: String(p?.parcel_id ?? ''), worker: workerName(h.cut_by ?? job?.worker_id), product: '', productId: '', crates: n.known ? String(n.value) : undefined, destination: destinationOf(h, phoneDest) });
  }
  return out.sort((a, b) => a.at.localeCompare(b.at));
}
