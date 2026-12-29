import type { Row } from '../db/schema';
import type { ReiLine } from './rei';
import { harvestGate, type Gate, type Source } from '../spray/harvest';
import { effectiveSprays } from '../spray/spray';

// «Κοπή σήμερα»: one line per growing planting. Free only when the stored label values say so; a missing waiting period is «unknown», never free.
// Information only: nothing here decides or changes a record.
const GROWING = new Set(['growing', 'harvesting']);
const text = (v: unknown): string => (typeof v === 'string' ? v : '');

export interface CutLine { id: string; parcelId: string; parcel: string; crop: string; cropId: string; state: 'free' | 'from' | 'unknown'; at: string; source: Source; late: boolean;
  /** True when at least one spray is recorded on this planting. A free line that was never sprayed has no label to speak of. */
  sprayed: boolean;
  /** hata-50: set on a FREE line whose field has a visible re-entry line; the row stays «free» for counting, but is never drawn as free. */
  rei?: ReiLine }
export interface CutToday {
  lines: CutLine[];
  /** Parcels with no growing planting: they say «Χωρίς φύτευση» and never count as «χωρίς αναμονή». */
  noPlanting: Row[];
  /** Parcels with at least one growing planting where every planting is free / where at least one is held or unknown. */
  freeParcels: number;
  heldParcels: number;
}

/** The sheet may say «the signed label shows the waiting is over» only when every free line was sprayed (a free, sprayed planting is free only through a signed label); otherwise the sentence over-promises and stays off. */
export const cutFreeWhy = (free: readonly CutLine[]): boolean => free.length > 0 && free.every((l) => l.state === 'free' && l.sprayed);

/** al-01a: the product page's «Για κοπή: n» is the number of this crop's rows that Σήμερα's list draws free: growing or harvesting, gate open, no re-entry line. Planned, finished, held and unknown never count. */
export const cropCutCount = (ct: CutToday, cropId: string): number => ct.lines.filter((l) => l.cropId === cropId && l.state === 'free' && l.rei === undefined).length;

export function cutToday(parcels: readonly Row[], plantings: readonly Row[], links: readonly Row[], sprays: readonly Row[], cropName: (id: unknown) => string, now: string, labels: readonly Row[], rei: ReadonlyMap<string, ReiLine> = new Map(), unreadable = false): CutToday {
  const lines: CutLine[] = [];
  const noPlanting: Row[] = [];
  let freeParcels = Number('0'); let heldParcels = Number('0');
  for (const p of parcels.filter((x) => !x.deleted_at)) {
    const mine = plantings.filter((x) => x.parcel_id === p.id && !x.deleted_at);
    const before = lines.length;
    let held = false;
    for (const pl of mine) {
      const jobs = new Set(links.filter((l) => l.planting_id === pl.id).map((l) => l.job_id));
      const sprayed = effectiveSprays(sprays).some((r) => jobs.has(r.job_id));
      const g: Gate = unreadable ? { ok: false, reason: 'unknown' } : harvestGate(String(pl.id), now, links, sprays, plantings, labels);   // hata-130: a table the phone could not read is not an empty one
      const base = { id: String(pl.id), parcelId: String(p.id), parcel: text(p.name), crop: cropName(pl.crop_id), cropId: text(pl.crop_id) };
      if (g.ok) { if (GROWING.has(text(pl.status))) lines.push({ ...base, state: 'free', at: '', source: 'label', late: false, sprayed, ...(rei.has(base.parcelId) ? { rei: rei.get(base.parcelId) } : {}) }); continue; }
      held = true;      // EVERY planting is gated, whatever its status: a sprayed planting that is «planned» or «finished» but not yet cut is never hidden
      if (g.reason === 'running' && g.until) lines.push({ ...base, state: 'from', at: g.until, source: g.source ?? 'label', late: g.late === true, sprayed });
      else lines.push({ ...base, state: 'unknown', at: '', source: 'label', late: false, sprayed });
    }
    if (lines.length === before) { noPlanting.push(p); continue; }
    if (held) heldParcels += 1; else freeParcels += 1;
  }
  return { lines, noPlanting, freeParcels, heldParcels };
}
