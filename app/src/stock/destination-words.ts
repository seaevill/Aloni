// Pure words for where a harvest went. The server column (SQL 0036) says 'store' or 'direct' (EMPTY = unknown, never defaulted); the phone's own word for a direct dispatch is 'dispatch'.
export type PhoneDestination = 'store' | 'dispatch';
export const serverDestination = (d: PhoneDestination): 'store' | 'direct' => (d === 'dispatch' ? 'direct' : 'store');
export const isDispatch = (v: unknown): boolean => v === 'dispatch' || v === 'direct';

/** Where Ιστορικό says a harvest went: the synced row's own column first, else the answer kept on this phone (until the server column is on), else 'unknown' (never defaulted). A 'dispatch' column on a row is NOT trusted as direct here (see HarvestHistory's Demo rule), so it is read through `rowDestination` by the caller when needed. */
export type HistoryDestination = 'store' | 'direct' | 'unknown';
export function historyDestination(row: { id?: unknown; destination?: unknown }, phone: Record<string, { d: PhoneDestination }>, rowDemo = false): HistoryDestination {
  if (row.destination === 'store') return 'store';
  if (row.destination === 'direct' || (rowDemo && row.destination === 'dispatch')) return 'direct';
  const own = typeof row.id === 'string' ? phone[row.id]?.d : undefined;
  return own === 'store' ? 'store' : own === 'dispatch' ? 'direct' : 'unknown';
}
