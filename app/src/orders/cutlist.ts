import type { CutLine } from '../summary/cutlist';

// ar-1a: «Κοπή σήμερα». Per crop ordered for today: crates ordered − crates cut today = crates still to cut. Only the orders and the harvest records feed that number (nothing is estimated, the store is not netted).
// The planting lists come from the harvest gate (summary/cutlist.ts): a planting is listed as FREE only when the gate says so; one with a running waiting period (or a re-entry line) and one with an unknown waiting period
// are listed apart and are never counted as free (QA P0-2). There is no total across crops (council, hata-67). Information only: the app reports, the farmer decides what to cut.
export interface CutListCrop {
  slug: string;
  ordered: number;
  cutToday: number;
  /** crates ordered − crates cut today, never below 0; the two numbers it comes from are shown with it */
  toCut: number;
  /** plantings whose gate is open (the ONLY list that may be called «Χωρίς αναμονή») */
  free: CutLine[];
  /** a running waiting period, or a re-entry line on the field: they do not count */
  waiting: CutLine[];
  /** the waiting period is unknown (unsigned or missing label values): it does not count */
  unknown: CutLine[];
  /** a table behind the waiting periods could not be read: no planting is listed or counted for this crop */
  unreadable: boolean;
}

const sumOf = (xs: readonly number[]): number => xs.reduce((a, b) => a + b, Number('0'));
const crates = (rec: Readonly<Record<string, number>>, slug: string): number => sumOf(Object.entries(rec).filter(([k]) => k === slug).map(([, v]) => v));

/** One row per crop that has an order today (slug order). `lines` are the plantings of `cutToday()`; a planting is matched to a crop by `slugOfCrop(line.cropId)`. */
export function cutListToday(ordered: Readonly<Record<string, number>>, cutToday: Readonly<Record<string, number>>, lines: readonly CutLine[], slugOfCrop: (cropId: string) => string, unreadable = false): CutListCrop[] {
  const slugs = Object.keys(ordered).filter((s) => crates(ordered, s) > Number('0')).sort();
  return slugs.map((slug): CutListCrop => {
    const o = crates(ordered, slug);
    const c = crates(cutToday, slug);
    const mine = unreadable ? [] : lines.filter((l) => slugOfCrop(l.cropId) === slug);
    const open = (l: CutLine): boolean => l.state === 'free' && l.rei === undefined;
    return {
      slug, ordered: o, cutToday: c, toCut: o > c ? o - c : Number('0'), unreadable,
      free: mine.filter(open),
      waiting: mine.filter((l) => !open(l) && (l.state === 'from' || l.rei !== undefined)),
      unknown: mine.filter((l) => l.state === 'unknown'),
    };
  });
}

/** How many plantings of the crop may be cut now; undefined when the tables could not be read (unknown, never 0). */
export const freeCount = (r: CutListCrop): number | undefined => (r.unreadable ? undefined : r.free.length);
