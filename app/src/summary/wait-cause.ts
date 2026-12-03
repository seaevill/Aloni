import type { Row } from '../db/schema';
import { statusOf } from '../labels/label-use';
import { harvestGate } from '../spray/harvest';
import { effectiveSprays } from '../spray/spray';

// ev-41: WHICH product makes a planting's wait unknown, and why, read from the same records and the same gate (harvestGate, spraying by spraying). Display only: it never opens, shortens or defaults anything.
// `changed` = a signed label edited after signing (the app's own «Άλλαξε μετά την υπογραφή»); `unsigned` wins when both kinds exist for the product.
// `other` = the gate says unknown but the records do not show a label problem (e.g. no product on the spraying, an unreadable stored period): the screen then says the cause is not determined.
export type WaitCause = 'no_label' | 'unsigned' | 'changed' | 'missing_value' | 'other';
export interface UnknownWait { productId: string | undefined; cause: WaitCause }
const text = (v: unknown): string => (typeof v === 'string' ? v : '');

export function unknownWaitCauses(plantingId: string, now: string, links: readonly Row[], sprays: readonly Row[], plantings: readonly Row[], labels: readonly Row[]): UnknownWait[] {
  const jobs = new Set(links.filter((l) => l.planting_id === plantingId).map((l) => text(l.job_id)));
  const crop = plantings.find((p) => p.id === plantingId)?.crop_id;
  const out: UnknownWait[] = [];
  for (const sp of effectiveSprays(sprays.filter((s) => jobs.has(text(s.job_id))))) {
    const g = harvestGate(plantingId, now, links, [sp], plantings, labels);
    if (g.ok || g.reason !== 'unknown') continue;
    const productId = text(sp.product_id) || undefined;
    const mine = productId === undefined ? [] : labels.filter((l) => l.product_id === productId && l.crop_id === crop && (!l.deleted_at || l.id === sp.label_use_id));
    const states = mine.map(statusOf);
    const cause: WaitCause = productId === undefined ? 'other' : mine.length === 0 ? 'no_label' : states.includes('blocked') ? 'missing_value' : states.includes('unsigned') ? 'unsigned' : states.includes('changed') ? 'changed' : 'other';
    if (!out.some((o) => o.productId === productId && o.cause === cause)) out.push({ productId, cause });
  }
  return out;
}
