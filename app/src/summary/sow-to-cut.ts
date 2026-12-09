import { parseWhole } from '@aloni/rules-core';
import type { Row } from '../db/schema';
import { validDay } from '../money/ledger';
import { athensDayOf } from '../orders/tomorrow';

// ar-3a (F3) «Από τη σπορά ως την κοπή»: per crop x sowing month, how many days passed from sowing to the FIRST cut, from the grower's OWN records only.
// A pure report of what was recorded: no book value, no default, no advice. Fewer than 2 plantings in a cell = `few` («λίγα δεδομένα»): then no min and no max are given at all.
// First cut of a planting = its earliest harvest that is not deleted, not on a cancelled/deleted job, with corrections applied (a harvest that another row amends is replaced by it).
// Days are whole Athens calendar days (never 24-hour clock steps, never the UTC day); the month is the Athens month of the sowing day. Every table is cut to ONE farm first,
// so a Demo row can never enter a real result (or the reverse), even when it points at the other farm's ids.
// Nothing is dropped silently: a planting whose sowing day or a harvest time cannot be read, or whose first cut is before its sowing, is counted in `skipped`;
// a sown planting with no usable cut yet is counted in `notCut` (never as 0 days).
export type SowToCutCell =
  | { cropId: string; month: number; kind: 'ok'; min: number; max: number; n: number; /** sown in this month, no cut yet */ notCut: number }
  | { cropId: string; month: number; kind: 'few'; n: number; notCut: number };
export interface SowToCut { cells: SowToCutCell[]; /** plantings that cannot be judged (unreadable time, cut before sowing, no crop) */ skipped: number; /** sown plantings with no cut yet, all cells together */ notCut: number }
export interface SowToCutData { farmId: string; plantings: readonly Row[]; harvests: readonly Row[]; jobs: readonly Row[] }

const DAY_MS = 86_400_000;
const text = (v: unknown): string => (typeof v === 'string' ? v : '');
const dayBetween = (from: string, to: string): number => (Date.parse(`${to}T12:00:00Z`) - Date.parse(`${from}T12:00:00Z`)) / DAY_MS;
/** A calendar day stays as it is; an instant is put on its Athens day; anything else is undefined. */
const dayOf = (v: unknown): string | undefined => { const s = text(v).trim(); return /^\d{4}-\d{2}-\d{2}$/.test(s) ? (validDay(s) ? s : undefined) : athensDayOf(s); };

export function sowToCut(d: SowToCutData): SowToCut {
  const own = (rows: readonly Row[]): Row[] => rows.filter((r) => r.farm_id === d.farmId);
  const dead = new Set(own(d.jobs).filter((j) => j.deleted_at || j.status === 'cancelled').map((j) => text(j.id)));
  const live = own(d.harvests).filter((h) => !h.deleted_at && !dead.has(text(h.job_id)));
  const amended = new Set(live.map((h) => h.amends_id).filter((x): x is string => typeof x === 'string'));
  const byPlanting = new Map<string, Row[]>();
  for (const h of live.filter((x) => !amended.has(text(x.id)))) byPlanting.set(text(h.planting_id), [...(byPlanting.get(text(h.planting_id)) ?? []), h]);

  const groups = new Map<string, { cropId: string; month: number; days: number[]; notCut: number }>();
  let skipped = 0;
  for (const p of own(d.plantings)) {
    if (p.deleted_at) continue;
    const sown = dayOf(p.sown_on);
    if (sown === undefined) { if (!(p.status === 'planned' && text(p.sown_on).trim() === '')) skipped += 1; continue; }   // only planned and not sown yet is not an error
    const cropId = text(p.crop_id);
    if (cropId === '') { skipped += 1; continue; }
    const cuts = (byPlanting.get(text(p.id)) ?? []).map((h) => dayOf(h.harvested_at));
    if (cuts.some((c) => c === undefined)) { skipped += 1; continue; }   // an unreadable time could be the earliest cut: this planting cannot be judged
    const first = cuts.flatMap((c) => (c === undefined ? [] : [c])).sort()[0];
    const days = first === undefined ? undefined : dayBetween(sown, first);
    if (days !== undefined && days < 0) { skipped += 1; continue; }
    const m = parseWhole<'Month'>(/^\d{4}-(\d{2})-/.exec(sown)?.[1] ?? '');
    if (!m.known) { skipped += 1; continue; }
    const month = m.value;
    const key = `${cropId}|${month}`;
    const g = groups.get(key) ?? { cropId, month, days: [], notCut: 0 };
    if (days === undefined) g.notCut += 1; else g.days.push(days);
    groups.set(key, g);
  }
  const cells = [...groups.values()].sort((a, b) => (a.cropId === b.cropId ? a.month - b.month : a.cropId < b.cropId ? -1 : 1)).map((g): SowToCutCell => {
    const [lo, hi] = [Math.min(...g.days), Math.max(...g.days)];
    return g.days.length < 2 ? { cropId: g.cropId, month: g.month, kind: 'few', n: g.days.length, notCut: g.notCut } : { cropId: g.cropId, month: g.month, kind: 'ok', min: lo, max: hi, n: g.days.length, notCut: g.notCut };
  });
  return { cells, skipped, notCut: cells.reduce((sum, c) => sum + c.notCut, 0) };
}
