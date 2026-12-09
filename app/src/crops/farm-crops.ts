import type { AppDB } from '../db/schema';

/**
 * «The farm's crops» = the crops this farm has a (not removed) planting for. THE one definition: pickers that want the farm's own crops first read it here.
 * Per farm id, so the Demo farm and a real farm never see each other's plantings. Read-only.
 */
export async function farmCropSlugs(db: AppDB, farm: string): Promise<Set<string>> {
  const [plantings, crops] = await Promise.all([db.plantings.where('farm_id').equals(farm).toArray(), db.crops.where('farm_id').equals(farm).toArray()]);
  const grown = new Set(plantings.filter((p) => !p.deleted_at).map((p) => String(p.crop_id)));
  return new Set(crops.filter((c) => grown.has(c.id) && typeof c.slug === 'string' && c.slug !== '').map((c) => String(c.slug)));
}

/** Display order only: the farm's crops first, every other crop after them, both groups in their original order. Nothing is added or dropped. */
export function farmCropsFirst<T extends { slug: string }>(list: readonly T[], own: ReadonlySet<string>): T[] {
  return [...list.filter((c) => own.has(c.slug)), ...list.filter((c) => !own.has(c.slug))];
}
