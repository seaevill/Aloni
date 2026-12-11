import type { StoreLine } from '../stock/store-stock';
import { outKey, type OutRecord } from '../stock/store-out';
import type { CropSupply } from './available';
import type { DispatchClient } from './dispatch';

// hata-67 (council Q2): the ONE place that says what we know about a crop's crates for a day. The loads board, the crop sheet and the Σήμερα line all read it, so they cannot disagree (evidence B8).
// Until Bora chooses the formula for a shortfall (does the store serve tomorrow's orders?) this returns FACTS only: ordered · in store · cut today. There is deliberately no gap / state / total field.
// Held or unknown plantings never count as supply (QA P0-2); the harvest gate is not touched (CropSupply comes from it).
export interface CropFacts {
  slug: string;
  ordered: number;
  /** crates the store records hold after the loads already confirmed; undefined = no record that says «store» (unknown, never 0) */
  inStore: number | undefined;
  cutToday: number;
  /** growing plantings exist but ALL of them are held or unknown: nothing of this crop can be cut now */
  noCut: boolean;
  /** op-3e (B5): crates cut for this crop with no destination written (a worker saved without choosing). Said next to the store figure, never added to it, never 0; absent when there are none. */
  unknownDestination?: number;
}

export function cropFacts(slug: string, ordered: number, cutToday: number, line: StoreLine | undefined, supply: CropSupply | undefined): CropFacts {
  const facts: CropFacts = { slug, ordered, inStore: line !== undefined && line.store > 0 ? line.left : undefined, cutToday, noCut: supply !== undefined && supply.free === 0 && (supply.unreadable === true || supply.held + supply.unknown > 0) };
  if (line !== undefined && line.unknown > Number('0')) facts.unknownDestination = line.unknown;       // op-3e (B5): only said when there are such crates
  return facts;
}

const sumOf = (xs: readonly number[]): number => xs.reduce((a, b) => a + b, Number('0'));
/** The crates recorded for one crop in a per-crop table; a crop that is not in the table has none (a sum of nothing, not a default). */
export const cratesOf = (rec: Readonly<Record<string, number>>, slug: string): number => sumOf(Object.entries(rec).filter(([k]) => k === slug).map(([, v]) => v));

export interface LoadFactsInput { ordered: Readonly<Record<string, number>>; cutToday: Readonly<Record<string, number>>; store: readonly StoreLine[]; supply: Readonly<Record<string, CropSupply>> }
/** One row per crop that is ordered or was cut today, sorted by slug. */
export function loadFacts(input: LoadFactsInput): CropFacts[] {
  const slugs = [...new Set([...Object.keys(input.ordered), ...Object.keys(input.cutToday)])].sort();
  const rows = slugs.map((slug) => cropFacts(slug, cratesOf(input.ordered, slug), cratesOf(input.cutToday, slug), input.store.find((l) => l.slug === slug), input.supply[slug]));
  return rows.filter((r) => r.ordered > Number('0') || r.cutToday > Number('0'));
}

/** The ordered crops that cannot be cut now (slug order). */
export const noCutSlugs = (facts: readonly CropFacts[]): string[] => facts.filter((f) => f.noCut && f.ordered > Number('0')).map((f) => f.slug);

/** How many client × crop loads of `day` have no «Φορτώθηκε» record. A product without a crop link cannot be marked anywhere (the button lives on the crop sheet), so it is not counted here; the board says it apart. */
export function unmarkedLoads(clients: readonly DispatchClient[], day: string, outs: Readonly<Record<string, OutRecord>>): number {
  const lines = clients.flatMap((c) => c.items.flatMap((i) => (i.slug === undefined ? [] : [outKey(day, c.clientId, i.slug)])));
  return lines.filter((k) => !Object.hasOwn(outs, k)).length;
}
