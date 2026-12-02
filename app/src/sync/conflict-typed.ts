// ev-38: after a refusal for conflict the phone shows the SERVER's version of the record; what the person typed survives only inside the refused op. This lists the fields that differ, so the refused sheet can show them (read-only) and the change can be made again.
export interface TypedField { field: string; typed: string; now: string }

/** Bookkeeping the person never typed: who wrote it, when, and the row's identity. */
const SKIP = new Set(['id', 'farm_id', 'device_id', 'actor_id', 'created_at', 'updated_at', 'server_seq', 'edit_reason']);
const text = (v: unknown): string => (v === null || v === undefined ? '' : typeof v === 'string' ? v : JSON.stringify(v));

export function changedFields(typed: unknown, now: unknown): TypedField[] {
  if (typeof typed !== 'object' || typed === null || Array.isArray(typed)) return [];
  const cur = typeof now === 'object' && now !== null ? (now as Record<string, unknown>) : {};
  const out: TypedField[] = [];
  for (const [field, v] of Object.entries(typed as Record<string, unknown>)) {
    if (SKIP.has(field)) continue;
    if (text(v) !== text(cur[field])) out.push({ field, typed: text(v), now: text(cur[field]) });
  }
  return out;
}
