// The sync engine: the outbox goes to the server (apply_ops), the server's changes come back (pull). PURE of any network: it talks to a Transport, so it is
// tested against a fake server. Nothing here runs unless config.SYNC_CONNECTED is true and a Transport exists (the live switch is Bora's, after the
// 0001–0017 migrations and a real account trial). Every call is safe to repeat: ops carry their op_id, pull is a cursor.
import type { AppDB, OutboxRow, Row } from '../db/schema';
import { RPC_PREFIX } from '../repo';
import { NoAccessError, suspectsMembership } from './access';
import { noteSeen } from './clock';
import { uploadMedia, type MediaPut } from './media';
import { applyPulled, clearReset, getCursor, markAcked, markPullDone, markRejected, noteResetSeen, reconcileAfterReset, replaceWeather, resetOpen, setCursor, type ServerAnswer } from '../repo/sync-apply';

export interface PulledRow { table: string; x: string; seq: number; row: Row }
export interface PullAnswer { rows: PulledRow[]; more: boolean; reset: boolean; cursor: unknown }
export interface Transport {
  /** One call = one batch of ops; the answer lists one entry per op (op_id, status, and for a refusal code + reason). */
  applyOps(ops: readonly Record<string, unknown>[]): Promise<Array<ServerAnswer & { op_id: string }>>;
  pull(farmId: string, cursor: unknown, limit: number): Promise<PullAnswer>;
  /** A queued server call (rpc:<name> in the outbox). ok:false = the server REFUSED it (final); a network or server failure THROWS (the op stays pending). */
  /** The weather of the farm's parcels (farm_weather). Optional: a server without it simply shows no weather. */
  weather?(farmId: string): Promise<Array<{ parcel_id: string; days: unknown[] }>>;
  rpc(name: string, args: Record<string, unknown>): Promise<{ ok: true } | { ok: false; code: string; reason: string }>;
  /** hata-93: is this account still an ACTIVE member of the farm? Read from the account's own farm_members row. Optional: without it nothing can be confirmed and nothing is stopped. A network failure THROWS. */
  membership?(farmId: string): Promise<'active' | 'inactive'>;
}

/** Throws NoAccessError only when the server CONFIRMS the membership is closed. Asked only after a suspicious answer (see MEMBERSHIP_SUSPECT_CODES): nothing is marked refused first, so the records stay pending. */
async function stopIfShutOut(tr: Transport, farmId: string, codes: ReadonlyArray<string | undefined>): Promise<void> {
  if (tr.membership && codes.some(suspectsMembership) && (await tr.membership(farmId)) === 'inactive') throw new NoAccessError(farmId);
}

const BATCH = 50;
const PULL_LIMIT = 500;

/** The op as the server wants it: the queue entry plus the group fields (the server applies one phone transaction all or none). */
export const toWire = (o: OutboxRow): Record<string, unknown> => ({
  op_id: o.op_id, farm_id: o.farm_id, table: o.table, row_id: o.row_id, op: o.op, row: o.row, device_id: o.device_id, actor_id: o.actor_id, at: o.at,
  ...(o.group_id ? { group_id: o.group_id, group_size: o.group_size } : {}),
});

/** On the same instant a parent goes before its children (a parcel before its planting, a job before its spray): the server checks references. */
const RANK = ['media', 'parcels', 'crops', 'products', 'workers', 'label_uses', 'stock_lots', 'plantings', 'jobs', 'job_plantings', 'job_spray', 'stock_movements', 'job_harvest', 'soil_tests', 'water_tests', 'observations', 'farm_settings', 'worker_cards', 'customers', 'customer_orders', 'crop_targets', 'day_notes', 'field_cuts', 'field_work'];
const rankOf = (table: string): number => RANK.indexOf(table);   // a table not listed (none exists) sorts first

/** The order ops are sent in: the phone's counter (`seq`), never its clock. An entry from before the counter has none and goes first, by its time. On the same counter value (one phone transaction) a parent goes before its children. */
export function sendOrder(a: OutboxRow, b: OutboxRow): number {
  const x = orderKey(a); const y = orderKey(b);
  return x < y ? -1 : x > y ? 1 : rankOf(a.table) - rankOf(b.table);
}
/** Text that sorts in send order: an entry from before the counter («0» + its time) before any counted one («1» + the counter, padded). */
const orderKey = (o: OutboxRow): string => (o.seq === undefined ? `0${o.at}` : `1${String(o.seq).padStart(16, '0')}`);

/** Pending ops in the order they were written, cut into batches that NEVER split a group (a group is sent whole or not at all). */
export function batches(pending: readonly OutboxRow[]): OutboxRow[][] {
  const ordered = [...pending].sort(sendOrder);
  const units: OutboxRow[][] = [];
  for (const o of ordered) { const last = units[units.length - 1]; if (o.group_id && last?.[0]?.group_id === o.group_id) last.push(o); else units.push([o]); }
  const out: OutboxRow[][] = [];
  for (const u of units) { const cur = out[out.length - 1]; if (cur && cur.length + u.length <= BATCH) cur.push(...u); else out.push([...u]); }
  return out;
}

/**
 * PostgreSQL errors that say «not now», not «no»: 40P01 deadlock_detected, 55P03 lock_not_available, 57014 query_canceled (a statement timeout; listed defensively: PostgreSQL's `exception when others` does not catch QUERY_CANCELED, so it most likely fails the whole call and the ops simply stay pending). apply_ops runs every op in its own
 * sub-transaction and answers a failed one as `rejected` with the SQLSTATE; for these three the op did NOT fail on its merits, so it stays pending and goes again on a later round.
 * 40001 (serialization_failure) is deliberately NOT here: migration 0044 raises it for the ev-38 «conflict: …» refusal, which is final and must be shown as refused.
 */
export const TRANSIENT_CODES: ReadonlySet<string> = new Set(['40P01', '55P03', '57014']);
const isTransient = (code: string | undefined): boolean => code !== undefined && TRANSIENT_CODES.has(code);

/**
 * How many rounds IN A ROW the same op (or group) may get a transient answer before the phone calls it «stuck». The runner goes every minute, so 5 is about 5 minutes of the server saying «not now» to the SAME record:
 * longer than any deadlock or lock wait that clears by itself, short enough that a person waiting for a record is told the same hour. «Stuck» is only a signal: the op stays pending and goes again every round, it is never deleted or marked refused.
 */
export const STUCK_AFTER = 5;
const heldRuns = new Map<string, { key: string; n: number }>();   // per farm: the unit (group id, else op id) the last round was held on, and how many rounds in a row. In memory: a restart of the app starts the count again.
/** Records this round's hold (a unit key) or its absence (undefined), and says whether the hold has reached STUCK_AFTER. A round that threw (a network error) never calls this: it is neither a transient answer nor a success. */
function noteHold(farmId: string, key: string | undefined): boolean {
  if (key === undefined) { heldRuns.delete(farmId); return false; }
  const prev = heldRuns.get(farmId);
  const n = prev?.key === key ? prev.n + 1 : 1;
  heldRuns.set(farmId, { key, n });
  return n >= STUCK_AFTER;
}

/** Sends everything pending for one farm. Accepted (or already known) ops leave the queue; refused ones stay, with the server's reason. A network error stops quietly: the ops stay pending. A TRANSIENT server error (TRANSIENT_CODES) also leaves the op pending, and stops the round (a later op may depend on it); the next normal round sends it again. `retry` = a unit was held this round; `stuck` = the same unit has now been held STUCK_AFTER rounds in a row (hata-98; a signal only, the op stays pending). */
export async function push(db: AppDB, tr: Transport, farmId: string): Promise<{ sent: number; rejected: number; retry?: number; stuck?: boolean }> {
  const all = await db.outbox.where('farm_id').equals(farmId).and((o) => o.status === 'pending').toArray();
  let sent = 0; let rejected = 0;
  // ONE order for records and queued server calls: a call made between two writes is sent between them (a table op may depend on it and the other way round).
  const ordered = [...all].sort(sendOrder);
  for (let i = 0; i < ordered.length;) {
    const o = ordered[i]!;
    if (o.table.startsWith(RPC_PREFIX)) {
      const r = await tr.rpc(o.table.slice(RPC_PREFIX.length), o.row as Record<string, unknown>);
      if (!r.ok && isTransient(r.code)) return { sent, rejected, retry: 1, stuck: noteHold(farmId, o.op_id) };   // the call stays pending; nothing after it is sent this round
      if (!r.ok) await stopIfShutOut(tr, farmId, [r.code]);
      if (r.ok) { await markAcked(db, [o.op_id]); sent++; } else { await markRejected(db, new Map([[o.op_id, { status: 'rejected', code: r.code, reason: r.reason }]])); rejected++; }
      i++;
      continue;
    }
    let j = i;
    while (j < ordered.length && !ordered[j]!.table.startsWith(RPC_PREFIX)) j++;   // the run of table ops up to the next queued call
    for (const b of batches(ordered.slice(i, j))) {
      const answers = new Map((await tr.applyOps(b.map(toWire))).map((a) => [a.op_id, a] as const));
      const ok: string[] = []; const bad = new Map<string, ServerAnswer>(); const again = new Set<string>();
      for (const x of b) {
        const a = answers.get(x.op_id);
        if (a?.status === 'applied' || a?.status === 'duplicate') ok.push(x.op_id);
        else if (a?.status === 'rejected' && isTransient(a.code)) again.add(x.group_id ?? x.op_id);   // pending, not refused; a group stays whole
        else bad.set(x.op_id, a ?? { status: 'rejected', code: 'no_answer', reason: 'the server gave no answer for this op' });
      }
      for (const x of b) if (bad.has(x.op_id) && again.has(x.group_id ?? x.op_id)) bad.delete(x.op_id);   // a group with a transient member is retried whole
      if (ok.length) await markAcked(db, ok);
      if (bad.size) { await stopIfShutOut(tr, farmId, [...bad.values()].map((a) => a.code)); await markRejected(db, bad); }   // a closed membership is checked BEFORE anything is marked refused
      sent += ok.length; rejected += bad.size;
      if (again.size) return { sent, rejected, retry: again.size, stuck: noteHold(farmId, [...again][0]) };   // later batches wait for the next round
    }
    i = j;
  }
  noteHold(farmId, undefined);   // a round with no hold ends the count
  return { sent, rejected };
}

/** The server's cursor says whose view this phone has: `v` = 'owner' for the owner, a fingerprint of her jobs for a worker. Anything unreadable is NOT a worker (nothing is removed on a guess). */
const viewOf = (cursor: unknown): 'owner' | 'worker' | 'unknown' => {
  const v = typeof cursor === 'object' && cursor !== null ? (cursor as { v?: unknown }).v : undefined;
  return v === 'owner' ? 'owner' : typeof v === 'string' && v !== '' ? 'worker' : 'unknown';
};

/** Fetches what changed on the server since this phone's cursor. A `reset` (another generation of the server, or other jobs visible to this worker) means «everything again»: the rows are simply applied again, which is safe. */
export async function pull(db: AppDB, tr: Transport, farmId: string): Promise<{ written: number; reset: boolean }> {
  let cursor: unknown = await getCursor(db, farmId);
  let written = 0; let reset = false;
  let tracking = await resetOpen(db, farmId);   // a reset cut short by an earlier error is still open: finish it
  let worker = false;
  for (let guard = 0; guard < 1000; guard++) {
    const a = await tr.pull(farmId, cursor, PULL_LIMIT);
    if (a.reset && a.rows.length === 0 && !a.more) await stopIfShutOut(tr, farmId, ['P0002']);   // a reset that brings NOTHING: an account with access always sees the farm's rows; checked before the phone trims or moves its cursor
    reset = reset || a.reset;
    const rows = a.rows.map((r) => ({ table: r.table, row: r.row }));
    written += await applyPulled(db, farmId, rows);
    noteSeen(Date.now());   // clock sanity (hata-13): the pull time is the newest moment this phone has seen
    if (a.reset || tracking) { await noteResetSeen(db, farmId, rows, a.reset); tracking = true; }   // a new `reset` starts the memory afresh
    cursor = a.cursor;
    worker = viewOf(cursor) === 'worker';
    await setCursor(db, farmId, cursor); // after the rows are in: a crash in between only repeats a page
    if (!a.more) {
      await markPullDone(db, farmId);
      if (tracking) { if (worker) await reconcileAfterReset(db, farmId); else await clearReset(db, farmId); }   // only a worker's phone is ever trimmed
      break;
    }
  }
  return { written, reset };
}

const WEATHER_EVERY_MS = 10 * 60_000;
const weatherAsked = new Map<string, number>();
/** Fetches the weather (at most every 10 minutes per farm); true = the phone's weather was replaced. A failure leaves what the phone has and NEVER fails the round: the weather is information only. */
export async function pullWeather(db: AppDB, tr: Transport, farmId: string, now: number): Promise<boolean> {
  if (!tr.weather) return false;
  const last = weatherAsked.get(farmId);
  if (last !== undefined && now - last < WEATHER_EVERY_MS) return false;
  try {
    const parcels = await tr.weather(farmId);
    weatherAsked.set(farmId, now);
    if (!Array.isArray(parcels)) return false;
    await replaceWeather(db, farmId, parcels);
    return true;
  } catch { return false; }
}

/** One round: push, then the photo bytes (when an uploader is wired; a failure fails the round), then pull, then the weather. */
export async function syncOnce(db: AppDB, tr: Transport, farmId: string, media?: MediaPut) {
  const p = await push(db, tr, farmId);
  const photos = media ? (await uploadMedia(db, media, farmId, 2)).uploaded : undefined;   // undefined = no uploader wired   // the photo record is acked by push; its bytes go up here, and the record says «sent» only when they have (marks.ts)
  const q = await pull(db, tr, farmId);
  const weather = await pullWeather(db, tr, farmId, Date.now());
  return { sent: p.sent, rejected: p.rejected, retry: p.retry, stuck: p.stuck === true, written: q.written, reset: q.reset, weather, photos };
}
