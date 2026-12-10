import { parseWhole } from '@aloni/rules-core';
import type { Row } from '../db/schema';
import { CATALOG } from '../crops/catalog';
import { harvestGate } from '../spray/harvest';
import { slugByPlanting } from '../summary/harvest-crop';
import { athensWindow, inWindow, lacksTime } from '../summary/today';

// «Διαθέσιμες κλούβες»: per crop, what can be CUT now and what is held. Only plantings whose waiting periods are over count as supply; one with a running or unknown
// waiting period is listed as held and NEVER counted (QA P0-2). No yield is estimated: there is no figure for it, so the crates actually cut (last 7 Athens days) are shown instead.

/** `unreadable` (hata-129): one of the reads behind the waiting periods failed, so nothing about this crop's supply is known: no count may be drawn or relied on, and `free` stays 0 (never a default of «free»). */
export interface CropSupply { slug: string; free: number; held: number; unknown: number; cut7: number; noTime: number; unreadable?: true }
export type SowHint = 'ready' | 'held' | 'none' | 'unknown';
const text = (v: unknown): string => (typeof v === 'string' ? v : '');
const GROWING = new Set(['growing', 'harvesting']);

export function supplyByCrop(nowIso: string, crops: readonly Row[], plantings: readonly Row[], links: readonly Row[], sprayRows: readonly Row[], harvests: readonly Row[], labels: readonly Row[], unreadable = false): Record<string, CropSupply> {
  const slugOf = new Map(crops.map((c) => [text(c.id), text(c.slug)]));
  const whole = nowIso.replace(/\.\d+Z$/, 'Z');
  const week = athensWindow(nowIso, 7);                       // hata-78: the same 7 Athens calendar days as the tile and its sheet, not a rolling 168 h
  const out: Record<string, CropSupply> = {};
  const of = (slug: string): CropSupply => (out[slug] ??= { slug, free: 0, held: 0, unknown: 0, cut7: 0, noTime: 0 });
  for (const p of plantings) {
    const slug = slugOf.get(text(p.crop_id));
    if (!slug || p.deleted_at) continue;
    if (!GROWING.has(text(p.status))) continue;
    const c = of(slug);
    if (unreadable) continue;                                  // hata-129: the waiting periods cannot be known, so the planting is not looked at (and never counted free)
    const g = harvestGate(text(p.id), whole, links, sprayRows, plantings, labels);
    if (g.ok) c.free += 1; else if (g.reason === 'unknown') c.unknown += 1; else c.held += 1;   // a bad clock time also blocks: counted as held
  }
  const harvestSlug = slugByPlanting(plantings, crops);        // op-3c: the shared harvest → planting → crop answer (archived plantings included)
  for (const h of harvests) {
    if (h.deleted_at) continue;
    const slug = harvestSlug.get(text(h.planting_id));
    const n = parseWhole<'Crates'>(text(h.crates_str));
    if (slug && n.known && inWindow(h.harvested_at, week)) of(slug).cut7 += n.value;
    if (slug && lacksTime(h)) of(slug).noTime += 1;               // hata-81: left out of the 7 days for want of a time, and said so on the line
  }
  if (unreadable) {                                           // hata-129: every crop the screens can name is «unreadable», including those whose plantings or crop rows could not be read at all (never «nothing is growing»)
    for (const slug of [...CATALOG.map((c) => c.slug), ...slugOf.values()]) if (slug) of(slug);
    for (const c of Object.values(out)) c.unreadable = true;
  }
  return out;
}

/** Information for the sowing screen (rule SOW is unsigned, so this only SHOWS): ordered, but nothing can be cut and nothing is growing → «none»; growing but held → «held». */
export function sowHint(s: CropSupply | undefined): SowHint {
  if (s?.unreadable) return 'unknown';                        // hata-129: neither «ready» nor «held» nor «nothing growing» is known
  if (s && s.free > 0) return 'ready';
  return s && s.held + s.unknown > 0 ? 'held' : 'none';
}
