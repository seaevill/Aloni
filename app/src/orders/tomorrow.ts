import { parseWhole } from '@aloni/rules-core';
import type { Row } from '../db/schema';
import { slugByPlanting } from '../summary/harvest-crop';
import type { KlouvesOrders } from './klouves';

// «Αύριο φεύγουν»: the crates ordered for a day per crop, and the crates ACTUALLY cut today. Information only; nothing is decided here.
//  * No yield is estimated (there is no figure for it): «cut today» is what the harvest records say, nothing else.
//  * hata-67: no shortfall is computed here any more (the board and the crop sheet used two formulas); `gap.ts` puts the facts together.
//  * The day is the Athens day (the midnight boundary is Europe/Athens, winter and summer time).
const DAY_MS = 86_400_000;
const text = (v: unknown): string => (typeof v === 'string' ? v : '');

/** The Athens calendar day (YYYY-MM-DD) of an instant; undefined for a time that cannot be read. */
export function athensDayOf(instant: string): string | undefined {
  const ms = Date.parse(instant);
  if (!Number.isFinite(ms)) return undefined;
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Athens', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(ms));
}
/** The calendar day after a YYYY-MM-DD (the calendar, not 24 hours of the clock). */
export const nextDay = (date: string): string => new Date(Date.parse(`${date}T12:00:00Z`) + DAY_MS).toISOString().slice(0, 10);

/** What was ordered for one day, per crop slug. hata-67: the facts per crop (ordered · in store · cut today) are put together in `gap.ts`, the one place that does it. */
export interface TomorrowBoard { date: string; ordered: Record<string, number>; /** any order at all for the day (a product without a crop link counts) */ hasOrders: boolean; /** products ordered that are not linked to a crop: counted, never dropped */ unmapped: number }

const sumOf = (xs: readonly number[]): number => xs.reduce((a, b) => a + b, Number('0'));

/** Crates cut on the given Athens day, per crop slug (whole crates only; anything else is not guessed). */
export function cutTodayBySlug(today: string, harvests: readonly Row[], plantings: readonly Row[], crops: readonly Row[]): Record<string, number> {
  const slugOfPlanting = slugByPlanting(plantings, crops);      // op-3c: archived plantings included, like every other crate count
  const parts = new Map<string, number[]>();
  for (const h of harvests) {
    if (h.deleted_at) continue;
    const slug = slugOfPlanting.get(text(h.planting_id));
    const n = parseWhole<'Crates'>(text(h.crates_str));
    if (slug && n.known && athensDayOf(text(h.harvested_at)) === today) parts.set(slug, [...(parts.get(slug) ?? []), n.value]);
  }
  return Object.fromEntries([...parts].map(([slug, xs]) => [slug, sumOf(xs)]));
}

export function tomorrowBoard(orders: KlouvesOrders | undefined, map: Readonly<Record<string, string>>, date: string): TomorrowBoard {
  const orderedParts = new Map<string, number[]>();
  const unmappedIds = new Set<string>();
  for (const items of Object.values(orders?.days?.[date] ?? {})) {
    for (const [productId, qty] of Object.entries(items)) {
      if (!(qty > sumOf([]))) continue;
      const slug = map[productId];
      if (slug === undefined) { unmappedIds.add(productId); continue; }
      orderedParts.set(slug, [...(orderedParts.get(slug) ?? []), qty]);
    }
  }
  const hasOrders = orderedParts.size > sumOf([]) || unmappedIds.size > sumOf([]);
  return { date, ordered: Object.fromEntries([...orderedParts].map(([slug, xs]) => [slug, sumOf(xs)])), hasOrders, unmapped: unmappedIds.size };
}
