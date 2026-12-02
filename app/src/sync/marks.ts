// E3: the per-record sync mark, from the outbox alone. «phone» = still waiting to be sent, «sent» = the server confirmed it, «rejected» = the server refused it (it stays on the phone),
// «phoneonly» = the server refused it and the owner pressed «Το είδα»: the record is still only on this phone and the app keeps saying so (F6).
// A record the outbox does not hold gets no mark: the app never claims «sent» for something it has no confirmation for.
export type Mark = 'phone' | 'sent' | 'rejected' | 'phoneonly';
const RANK: Record<Mark, number> = { sent: 0, phoneonly: 1, phone: 2, rejected: 3 };
const OF = { pending: 'phone', acked: 'sent', rejected: 'rejected', dismissed: 'phoneonly' } as const;

export type OpStatus = 'pending' | 'acked' | 'rejected' | 'dismissed';
/** The answer code of a refusal for conflict (migration 0044: «the record was changed on another phone»). */
export const CONFLICT_CODE = '40001';
export interface MarkOp { row_id: string; status: OpStatus; table?: string; at?: string; code?: string }

/**
 * The dismissed ops that still hold their record: a dismissed op is released only when a LATER op of the same record has been accepted (the owner re-saved the record and the server took it).
 * Without a time (`at`) nothing can be proven later, so the op keeps holding.
 */
export function heldDismissed<T extends MarkOp>(ops: readonly T[]): T[] {
  const lastAcked = new Map<string, string>();
  for (const o of ops) if (o.status === 'acked' && o.at !== undefined) { const k = `${o.table ?? ''}:${o.row_id}`; const have = lastAcked.get(k); if (have === undefined || o.at > have) lastAcked.set(k, o.at); }
  return ops.filter((o) => { if (o.status !== 'dismissed' || o.code === CONFLICT_CODE) return false;   // a seen conflict holds nothing: the pull brings the server's version
    const later = lastAcked.get(`${o.table ?? ''}:${o.row_id}`); return later === undefined || o.at === undefined || later <= o.at; });
}

export function recordMarks(ops: readonly MarkOp[]): Map<string, Mark> {
  const held = new Set(heldDismissed(ops));
  const out = new Map<string, Mark>();
  for (const o of ops) {
    if (o.status === 'dismissed' && !held.has(o)) continue;
    const m: Mark = OF[o.status];
    const have = out.get(o.row_id);
    if (have === undefined || RANK[m] > RANK[have]) out.set(o.row_id, m);
  }
  return out;
}
