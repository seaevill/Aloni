import { signal } from '@preact/signals';
import { heldDismissed, type MarkOp } from './marks';

/**
 * F7: the ids of append-only records (sprays, harvests) that the server REFUSED and that this phone still holds: a rejected op, or a refused-then-seen («Το είδα») op that nothing later released.
 * The record stays on the phone (never deleted); the app only stops treating it as accepted. Filled by `refreshPending`.
 */
export const refusedIds = signal<ReadonlySet<string>>(new Set());

const TABLES = new Set(['job_spray', 'job_harvest']);

export function refusedRecordIds(ops: readonly MarkOp[]): Set<string> {
  const held = new Set(heldDismissed(ops));
  return new Set(ops.filter((o) => o.table !== undefined && TABLES.has(o.table) && (o.status === 'rejected' || held.has(o))).map((o) => o.row_id));
}
