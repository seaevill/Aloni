import { acceptedSprays } from '../spray/spray';
import type { RegisterData } from './register';
import { FILL_IN, fillInOf, holderMissing, machineLines, type FillIn, type Holder } from './machine';

/** Where a missing value is entered: the registration number on the product, the ΟΣΔΕ code on the field, the start / BBCH / dose through a correction row of the spraying; `info` = nothing to type here. */
export type FillTarget = 'product-reg' | 'parcel' | 'spray' | 'info';
export interface FillItem { code: FillIn; target: FillTarget; productId?: string; parcelId?: string }
export interface FillRecord { sprayId: string; productId: string; items: FillItem[] }

const TARGET: Record<FillIn, FillTarget> = {
  missing_product_name: 'info', missing_treated_area: 'info', missing_eppo_code: 'info', missing_authorisation_number: 'product-reg',
  missing_start_time: 'spray', missing_bbch_stage: 'spray', dose_not_per_area: 'spray', missing_iacs_parcel_id: 'parcel', missing_holder: 'info',
};
const text = (v: unknown): string => (typeof v === 'string' ? v : '');

/** The register records (in force, oldest first) that still lack a value the Annex asks for, with where each value is entered. Reads only: nothing is filled in, defaulted or guessed. */
export function fillInRecords(d: RegisterData, holder?: Holder): FillRecord[] {
  const lines = machineLines(d, { name: '', vatId: '' });
  const out: FillRecord[] = [];
  for (const s of acceptedSprays(d.sprays).sort((a, b) => text(a.sprayed_at).localeCompare(text(b.sprayed_at)))) {
    const mine = d.links.filter((l) => l.job_id === s.job_id);
    const items: FillItem[] = [];
    const add = (i: FillItem) => { if (!items.some((x) => x.code === i.code && x.parcelId === i.parcelId)) items.push(i); };
    const own = lines.filter((l) => l.record_id === text(s.id));   // one line per linked planting (or one line when none is linked), in the same order as `mine`
    own.forEach((line, n) => {
      const parcelId = text(d.plantings.find((p) => p.id === mine[n]?.planting_id)?.parcel_id);
      for (const code of fillInOf(line)) {
        if (code === 'missing_iacs_parcel_id') add({ code, target: 'parcel', parcelId: parcelId || undefined });
        else add({ code, target: TARGET[code], productId: code === 'missing_authorisation_number' ? text(s.product_id) : undefined });
      }
    });
    if (holder && holderMissing(holder)) add({ code: 'missing_holder', target: 'info' });   // the producer name / ΑΦΜ: entered under Πληροφορίες, never guessed
    const rank = (i: FillItem) => FILL_IN.indexOf(i.code);
    if (items.length) out.push({ sprayId: text(s.id), productId: text(s.product_id), items: items.sort((a, b) => rank(a) - rank(b)) });
  }
  return out;
}

/** Gaps the owner cannot close by typing: the crop's EPPO code is left empty on purpose until the agronomist or a source proves one (eppo.ts). Everything else the Annex asks for can be entered in the app. */
export const NEEDS_SOURCE: readonly FillIn[] = ['missing_eppo_code'];

/** The same records as `fillInRecords`, in two lists: what the owner can fix (typed in the app) and what needs the agronomist or a source. A record with both kinds of gap is in both, each with only its own items. Nothing is dropped, and the register's exports and warning file still use the full list. */
export function fillInSplit(d: RegisterData): { fixable: FillRecord[]; needsSource: FillRecord[] } {
  const fixable: FillRecord[] = [];
  const needsSource: FillRecord[] = [];
  for (const r of fillInRecords(d)) {
    const mine = r.items.filter((i) => !NEEDS_SOURCE.includes(i.code));
    const theirs = r.items.filter((i) => NEEDS_SOURCE.includes(i.code));
    if (mine.length) fixable.push({ ...r, items: mine });
    if (theirs.length) needsSource.push({ ...r, items: theirs });
  }
  return { fixable, needsSource };
}
