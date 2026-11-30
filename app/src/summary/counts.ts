import type { Row } from '../db/schema';

/** «Καλλιέργειες N»: the crops that have a planting; the Demo counts the farm's crops only while it has no plantings (the same rule as the crops source sheet). */
export function cropsInUse(demo: boolean, crops: readonly Row[], plantings: readonly Row[]): number {
  const livePlantings = plantings.filter((p) => !p.deleted_at);
  return demo && livePlantings.length === 0 ? crops.filter((c) => !c.deleted_at).length : new Set(livePlantings.map((p) => p.crop_id)).size;
}
