// The sync engine: the outbox goes to the server (apply_ops), the server's changes come back (pull). PURE of any network: it talks to a Transport, so it is
// tested against a fake server. Nothing here runs unless config.SYNC_CONNECTED is true and a Transport exists (the live switch is Bora's, after the
// 0001–0017 migrations and a real account trial). Every call is safe to repeat: ops carry their op_id, pull is a cursor.
import type { AppDB, OutboxRow, Row } from '../db/schema';
import { RPC_PREFIX } from '../repo';
import { noteSeen } from './clock';
import { uploadMedia, type MediaPut } from './media';
import { CONFLICT_CODE } from './marks';
import { applyPulled, clearReset, getCursor, markAcked, markFullPullDone, markPullDone, needsFullPull, noteVersions, wantFullPull, markRejected, noteResetSeen, reconcileAfterReset, replaceWeather, resetOpen, setCursor, type ServerAnswer } from '../repo/sync-apply';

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
}

const BATCH = 50;
const PULL_LIMIT = 500;

/** The op as the server wants it: the queue entry plus the group fields (the server applies one phone transaction all or none). */
export const toWire = (o: OutboxRow): Record<string, unknown> => withBase(o, {
  op_id: o.op_id, farm_id: o.farm_id, table: o.table, row_id: o.row_id, op: o.op, row: o.row, device_id: o.device_id, actor_id: o.actor_id, at: o.at,
  ...(o.group_id ? { group_id: o.group_id, group_size: o.group_size } : {}),
});
/** ev-38: `base` travels only when the op has one (an update of a row whose version this phone knows); every other op is exactly what it was before. */
const withBase = (o: OutboxRow, wire: Record<string, unknown>): Record<string, unknown> => { if (typeof o.base === 'number') wire.base = o.base; return wire; };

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
  const rows = (xs: readonly OutboxRow[]) => new Set(xs.map((x) => `${x.table}:${x.row_id}`));
  // two ops of ONE row never share a call: the second needs the version the server answers for the first (ev-38). Order is kept: the call is closed, never skipped over.
  for (const u of units) { const cur = out[out.length - 1]; if (cur && cur.length + u.length <= BATCH && ![...rows(u)].some((k) => rows(cur).has(k))) cur.push(...u); else out.push([...u]); }
  return out;
}

/** Sends everything pending for one farm. Accepted (or already known) ops leave the queue; refused ones stay, with the server's reason. A network error stops quietly: the ops stay pending. */
export async function push(db: AppDB, tr: Transport, farmId: string): Promise<{ sent: number; rejected: number }> {
  const all = await db.outbox.where('farm_id').equals(farmId).and((o) => o.status === 'pending').toArray();
  let sent = 0; let rejected = 0;
  // ONE order for records and queued server calls: a call made between two writes is sent between them (a table op may depend on it and the other way round).
  const ordered = [...all].sort(sendOrder);
  for (let i = 0; i < ordered.length;) {
    const o = ordered[i]!;
    if (o.table.startsWith(RPC_PREFIX)) {
      const r = await tr.rpc(o.table.slice(RPC_PREFIX.length), o.row as Record<string, unknown>);
      if (r.ok) { await markAcked(db, [o.op_id]); sent++; } else { await markRejected(db, new Map([[o.op_id, { status: 'rejected', code: r.code, reason: r.reason }]])); rejected++; }
      i++;
      continue;
    }
    let j = i;
    while (j < ordered.length && !ordered[j]!.table.startsWith(RPC_PREFIX)) j++;   // the run of table ops up to the next queued call
    for (const b of batches(ordered.slice(i, j))) {
      const fresh = (await db.outbox.bulkGet(b.map((x) => x.op_id))).map((x, k) => x ?? b[k]!);   // the base an earlier call of this push has just updated
      const answers = new Map((await tr.applyOps(fresh.map(toWire))).map((a) => [a.op_id, a] as const));
      const ok: string[] = []; const bad = new Map<string, ServerAnswer>();
      for (const x of b) {
        const a = answers.get(x.op_id);
        if (a?.status === 'applied' || a?.status === 'duplicate') ok.push(x.op_id);
        else bad.set(x.op_id, a ?? { status: 'rejected', code: 'no_answer', reason: 'the server gave no answer for this op' });
      }
      if (ok.length) await markAcked(db, ok);
      await noteVersions(db, farmId, b, answers);
      if (bad.size) await markRejected(db, bad);
      if ([...bad.values()].some((a) => a.code === CONFLICT_CODE)) await wantFullPull(db, farmId);   // the row that moved may lie behind this phone's cursor
      sent += ok.length; rejected += bad.size;
    }
    i = j;
  }
  return { sent, rejected };
}

/** The server's cursor says whose view this phone has: `v` = 'owner' for the owner, a fingerprint of her jobs for a worker. Anything unreadable is NOT a worker (nothing is removed on a guess). */
const viewOf = (cursor: unknown): 'owner' | 'worker' | 'unknown' => {
  const v = typeof cursor === 'object' && cursor !== null ? (cursor as { v?: unknown }).v : undefined;
  return v === 'owner' ? 'owner' : typeof v === 'string' && v !== '' ? 'worker' : 'unknown';
};

/** Fetches what changed on the server since this phone's cursor. A `reset` (another generation of the server, or other jobs visible to this worker) means «everything again»: the rows are simply applied again, which is safe. */
export async function pull(db: AppDB, tr: Transport, farmId: string): Promise<{ written: number; reset: boolean }> {
  let cursor: unknown = (await needsFullPull(db, farmId)) ? null : await getCursor(db, farmId);   // ev-38: from the beginning once, so every row this phone holds gets its version
  let written = 0; let reset = false;
  let tracking = await resetOpen(db, farmId);   // a reset cut short by an earlier error is still open: finish it
  let worker = false;
  for (let guard = 0; guard < 1000; guard++) {
    const a = await tr.pull(farmId, cursor, PULL_LIMIT);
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
      await markFullPullDone(db, farmId);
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
  return { sent: p.sent, rejected: p.rejected, written: q.written, reset: q.reset, weather, photos };
}
