import type { Row } from '../db/schema';
import { reiLockParcel } from '../spray/harvest';
import { effectiveSprays } from '../spray/spray';

// Σήμερα → re-entry line: one line per field that was sprayed today (Athens day) or whose re-entry period is still running. Read-only: it only shows what reiLockParcel
// (the signed label's REI, never a typed or default value) already says. A missing or unsigned REI shows «unknown»; this screen never says «free».
export interface ReiLine { parcelId: string; parcel: string; state: 'running' | 'unknown'; /** UTC second the re-entry period ends (running only) */ until: string }

const ATHENS_DAY = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Athens', year: 'numeric', month: '2-digit', day: '2-digit' });
const athensDayOf = (iso: unknown): string | undefined => {
  if (typeof iso !== 'string') return undefined;
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? undefined : ATHENS_DAY.format(d);
};

/** hata-50: the field's re-entry line by parcel id. Display only: a planting on a field that has a line is never drawn as «free» (the per-planting harvest gate itself is unchanged). */
export const reiByParcel = (lines: readonly ReiLine[]): ReadonlyMap<string, ReiLine> => new Map(lines.map((l) => [l.parcelId, l] as const));

/** hata-130: `unreadable` = the phone could not READ the tables the lock is drawn from. Which field was sprayed is then not known, so EVERY field gets an «unknown» line (no field at all: one line without a name); never «no line». */
export function reiToday(parcels: readonly Row[], now: string, today: string, plantings: readonly Row[], links: readonly Row[], sprayRows: readonly Row[], labels: readonly Row[], unreadable = false): ReiLine[] {
  const out: ReiLine[] = [];
  if (unreadable) {
    const mine = parcels.filter((x) => !x.deleted_at);
    return mine.length === 0 ? [{ parcelId: '', parcel: '', state: 'unknown', until: '' }] : mine.map((p) => ({ parcelId: String(p.id), parcel: typeof p.name === 'string' ? p.name : '', state: 'unknown' as const, until: '' }));
  }
  const sprays = effectiveSprays(sprayRows);
  for (const p of parcels.filter((x) => !x.deleted_at)) {
    const pid = String(p.id);
    const lock = reiLockParcel(pid, now, plantings, links, sprayRows, labels);
    if (lock.state === 'running') { out.push({ parcelId: pid, parcel: typeof p.name === 'string' ? p.name : '', state: 'running', until: lock.until }); continue; }
    if (lock.state !== 'unknown') continue;
    const jobs = new Set(links.filter((l) => plantings.some((x) => x.id === l.planting_id && x.parcel_id === pid)).map((l) => l.job_id));
    if (sprays.some((s) => jobs.has(s.job_id) && athensDayOf(s.sprayed_at) === today)) out.push({ parcelId: pid, parcel: typeof p.name === 'string' ? p.name : '', state: 'unknown', until: '' });
  }
  return out.sort((a, b) => (a.state === b.state ? a.until.localeCompare(b.until) : a.state === 'unknown' ? -1 : 1));
}

/** lp-11: the owner's job form shows the SAME lines, only for the fields of the plantings chosen in the form. Display only: nothing here blocks or changes the job. */
export const reiForPlantings = (lines: readonly ReiLine[], chosen: readonly Row[]): ReiLine[] => {
  const fields = new Set(chosen.map((p) => String(p.parcel_id)));
  const mine = lines.filter((l) => fields.has(l.parcelId));
  // hata-130 fallback: the parcels could not be read, so reiToday gave ONE unnamed «unknown» line (parcelId ''); with a planting chosen it must still reach the form, never «no line»
  return mine.length === 0 && chosen.length > 0 ? lines.filter((l) => l.parcelId === '') : mine;
};
