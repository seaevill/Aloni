import type { Row } from '../db/schema';

// op-3c: THE one answer to «which crop did this harvest belong to?» (harvest → planting → crop). Every screen that counts crates by crop goes through here, so two screens can never
// disagree about the same crates. An ARCHIVED planting (`deleted_at`: the archive button, 5 s undo) is a finished planting: its crates were really cut, so they still count
// (DECISIONS 2026-11-21 E6 «a harvest counts even if its planting was archived later»; the same rule as `parcel-yield.ts`). Only a harvest whose planting (or crop) cannot be found at all has no crop,
// and it is left out as before: nothing here guesses a crop.
const text = (v: unknown): string => (typeof v === 'string' ? v : '');

/** planting id → crop id, archived plantings included. */
export const cropIdByPlanting = (plantings: readonly Row[]): Map<string, string> => new Map(plantings.map((p) => [text(p.id), text(p.crop_id)]));

/** planting id → crop slug, archived plantings included; a planting whose crop row is unknown is not in the map. */
export function slugByPlanting(plantings: readonly Row[], crops: readonly Row[]): Map<string, string> {
  const slugOfCrop = new Map(crops.map((c) => [text(c.id), text(c.slug)]));
  const out = new Map<string, string>();
  for (const p of plantings) { const slug = slugOfCrop.get(text(p.crop_id)); if (slug) out.set(text(p.id), slug); }
  return out;
}
