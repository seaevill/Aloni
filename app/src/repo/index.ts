import { heldDismissed, recordMarks, type Mark } from '../sync/marks';
import { refusedIds, refusedRecordIds } from '../sync/refused';
// THE write path. Every record the user creates or changes goes through put(): the row and its outbox entry are written in ONE
// transaction (both or neither). The Demo farm never gets an outbox entry. Append-only tables accept inserts only: a correction
// is a NEW row that points at the old one (`amends_id`). Nothing outside src/repo and src/db may write to Dexie (ESLint W01).
import { signal } from '@preact/signals';
import { DEMO_FARM_ID } from '../config';
import type { AppDB, OutboxRow, Row } from '../db/schema';

/** Records that are never changed or deleted once written (spray, harvest, stock movements, ...). */
export const APPEND_ONLY = ['job_spray', 'job_harvest', 'job_fertilise', 'job_irrigate', 'job_sow', 'stock_lots', 'stock_movements', 'observations', 'media'] as const;
export const isAppendOnly = (table: string) => (APPEND_ONLY as readonly string[]).includes(table);

/** The rows being removed from THIS phone's copy because the server no longer shows them to this worker (see evictFromServer). Empty at every other moment. */
const evicting = new Set<string>();
/**
 * The ONE way a record of an append-only table leaves this phone: a worker phone whose server stopped showing it (the job went to someone else). Only the local copy goes; the server's record is untouched.
 * The guard below stays shut for everything else, also while this runs (it is open for exactly these keys).
 */
export async function evictFromServer(db: AppDB, table: string, ids: readonly string[]): Promise<void> {
  const keys = ids.map((id) => `${table}:${id}`);
  for (const k of keys) evicting.add(k);
  try { await db.table(table).bulkDelete([...ids]); } finally { for (const k of keys) evicting.delete(k); }
}

/** Safety net behind put(): even a direct Dexie write to an append-only table throws. */
export function guardAppendOnly(db: AppDB): void {
  for (const table of db.tables) {
    if (!isAppendOnly(table.name)) continue;
    const refuse = (row: { farm_id?: string } | undefined) => { // the Demo farm's sample rows may be replaced and removed with the demo; a REAL record never
      if (row?.farm_id !== DEMO_FARM_ID) throw new Error(`${table.name} is append-only: insert an amending row instead`);
    };
    table.hook('updating', ((_mods: unknown, _key: unknown, obj: { farm_id?: string }) => refuse(obj)) as never);
    table.hook('deleting', ((key: unknown, obj: { farm_id?: string }) => { if (!evicting.has(`${table.name}:${String(key)}`)) refuse(obj); }) as never);
  }
}

/** Which phone (device_id) and which person (actor_id) wrote a record: two separate ids, created once on this phone. */
async function localId(db: AppDB, key: 'device_id' | 'actor_id'): Promise<string> {
  const row = await db.settings.get(key);
  if (row) return String(row.value);
  const value = crypto.randomUUID();
  await db.settings.put({ key, value });
  return value;
}
export const deviceId = (db: AppDB) => localId(db, 'device_id');
export const actorId = (db: AppDB) => localId(db, 'actor_id');

export type Op = 'insert' | 'update';

/** The next value of the send-order counter (F11). Call it inside a transaction that holds `settings`: a restart of the app or a wrong clock never makes it go back. */
async function nextSeq(db: AppDB): Promise<number> {
  const last = (await db.settings.get('op_seq'))?.value;
  let seq = 1;   // a phone that never wrote starts here
  if (typeof last === 'number' && Number.isSafeInteger(last) && last >= 1) seq = last + 1;
  await db.settings.put({ key: 'op_seq', value: seq });
  return seq;
}

/** The time of an outbox entry, STRICTLY increasing within this app: two writes in the same millisecond would otherwise tie, and the order the server sees them in (queued calls, ops) would be random. */
let lastAt = 0;
const stamp = (): string => { let t = Date.now(); if (t <= lastAt) t = lastAt + 1; lastAt = t; return new Date(t).toISOString(); };

interface Ids { device_id: string; actor_id: string }
async function enqueue(db: AppDB, farmId: string, table: string, rowId: string, op: Op, row: unknown, ids: Ids, seq: number, group?: { id: string; size: number }): Promise<void> {
  await db.outbox.add({ op_id: crypto.randomUUID(), farm_id: farmId, table, row_id: rowId, op, row, ...ids, at: stamp(), status: 'pending', ...(group ? { group_id: group.id, group_size: group.size } : {}), seq });
}

/** Where a restored record came from: its own device_id/actor_id are kept; only a record that never had one gets the backup's phone (never the restoring phone). */
export interface Origin { device_id: string }

/**
 * Every record carries who wrote it (actor_id) and on which phone (device_id), stamped once when it is first written. A restore keeps the
 * original ids and queues the record under them; it never relabels it with the restoring phone's ids.
 */
export async function put(db: AppDB, table: string, row: Row, op: Op = 'update', origin?: Origin): Promise<void> {
  await putMany(db, [{ table, row, op, origin }]);
}

export interface Write { table: string; row: Row; op?: Op; origin?: Origin }

/** Several records written in ONE transaction: all of them, with their outbox entries, or none (e.g. a stock lot and its first movement). */
export async function putMany(db: AppDB, writes: readonly Write[]): Promise<void> {
  await commit(db, writes);
  await refreshPending(db);
}

/** An update of ONE row, built from what is STORED: read, `build` and write (with its outbox entry) are one transaction. `build` must not be async; `undefined` writes nothing. */
export async function putFromStored(db: AppDB, table: string, id: string, build: (stored: Row | undefined) => Row | undefined): Promise<void> {
  await db.transaction('rw', [db.table(table), db.outbox, db.settings], async () => {
    const row = build(await db.table(table).get(id) as Row | undefined);
    if (row) await commit(db, [{ table, row, op: 'update' }]);
  });
  await refreshPending(db);
}

/** The write itself; inside an outer transaction it joins it. */
async function commit(db: AppDB, writes: readonly Write[]): Promise<void> {
  for (const w of writes) if (isAppendOnly(w.table) && (w.op ?? 'update') !== 'insert') throw new Error(`${w.table} is append-only: insert an amending row instead`);
  await db.transaction('rw', [...new Set(writes.map((w) => db.table(w.table))), db.outbox, db.settings], async () => {
    const mine: Ids = { device_id: await deviceId(db), actor_id: await actorId(db) };
    const queued = writes.filter((w) => w.row.farm_id !== DEMO_FARM_ID).length;
    const seq = await nextSeq(db);   // one value for the whole phone transaction: inside it the parents go before their children (RANK)
    const group = queued > 1 ? { id: crypto.randomUUID(), size: queued } : undefined; // one phone transaction = one group: all or none on the server
    for (const { table, row, op = 'update', origin } of writes) {
      const ids: Ids = origin
        ? { device_id: typeof row.device_id === 'string' ? row.device_id : origin.device_id, actor_id: typeof row.actor_id === 'string' ? row.actor_id : 'unknown' }
        : { device_id: typeof row.device_id === 'string' ? row.device_id : mine.device_id, actor_id: typeof row.actor_id === 'string' ? row.actor_id : mine.actor_id };
      const stamped: Row = { ...row, device_id: ids.device_id, ...(origin && typeof row.actor_id !== 'string' ? {} : { actor_id: ids.actor_id }) };
      await (op === 'insert' ? db.table(table).add(stamped) : db.table(table).put(stamped));
      if (row.farm_id !== DEMO_FARM_ID) await enqueue(db, row.farm_id, table, row.id, op, table === 'media' ? { ...stamped, data: undefined } : stamped, origin ? ids : mine, seq, group); // photo bytes stay in `media`; the upload reads them there
    }
  });
}

/** A setting key that carries the Demo farm id (cuts:<demo>, money:<demo>, ...): fictional, so it never travels in a real backup or to the server. */
export const isDemoKey = (key: string): boolean => key.includes(DEMO_FARM_ID);

/** Owner settings (e.g. the data controller details): same rule, one transaction, queued for sync. */
export async function putSetting(db: AppDB, farmId: string, key: string, value: unknown): Promise<void> {
  if (farmId === DEMO_FARM_ID || isDemoKey(key)) { await db.settings.put({ key, value }); return; }   // the Demo farm never reaches the server queue (safety rule 4)
  await db.transaction('rw', [db.settings, db.outbox], async () => {
    await db.settings.put({ key, value });
    await enqueue(db, farmId, 'settings', key, 'update', { key, value }, { device_id: await deviceId(db), actor_id: await actorId(db) }, await nextSeq(db));
  });
  await refreshPending(db);
}

export const pendingCount = (db: AppDB): Promise<number> => db.outbox.where('status').equals('pending').count();

/** What the screens show: how many records have not reached the server yet, and which ones (the unsynced dot). */
export const pendingOps = signal(0);
/** How many things the person DID are still waiting: one phone transaction (one spray = 4 operations) is ONE record. The chip says this number, never the technical one (hata-73). */
export const pendingRecords = signal(0);
export const unsyncedIds = signal<ReadonlySet<string>>(new Set());
/** One mark per record from the outbox (E3): on the phone / sent / refused. */
export const syncMarks = signal<ReadonlyMap<string, Mark>>(new Map());
/** Records the server REFUSED: they stay on the phone and on the screen until the owner has seen them (never silently dropped). */
export const rejectedOps = signal<readonly OutboxRow[]>([]);
/** Everything this phone holds that the server has NOT accepted: waiting, refused, and refused-then-seen («phone only»). The «delete the data on this phone» guard uses it (F6). */
export const unsentOps = signal(0);
export async function refreshPending(db: AppDB): Promise<void> {
  const rows = await db.outbox.where('status').equals('pending').toArray();
  pendingOps.value = rows.length;
  pendingRecords.value = new Set(rows.map((r) => r.group_id ?? r.op_id)).size;
  unsyncedIds.value = new Set(rows.map((r) => r.row_id));
  const all = await db.outbox.toArray();
  // a photo's record is acked before its bytes go up: until `media_up:<id>` is true it still says «phone», never «sent»
  const up = new Set((await db.settings.where('key').startsWith('media_up:').toArray()).filter((r) => r.value === true).map((r) => r.key.slice('media_up:'.length)));
  syncMarks.value = recordMarks(all.map((o) => (o.table === 'media' && o.status === 'acked' && !up.has(o.row_id) ? { ...o, status: 'pending' as const } : o)));
  rejectedOps.value = all.filter((o) => o.status === 'rejected');
  refusedIds.value = refusedRecordIds(all);
  unsentOps.value = rows.length + rejectedOps.value.length + heldDismissed(all).length;
}

/** A server call the phone queues like a record (the worker's «Έγινε» → complete_spray_job): sent by the sync engine, acked or refused like any op, visible in the same counters. */
export const RPC_PREFIX = 'rpc:';
export async function putRpc(db: AppDB, farmId: string, name: string, rowId: string, args: Record<string, unknown>): Promise<void> {
  await db.transaction('rw', [db.outbox, db.settings], async () => { await enqueue(db, farmId, `${RPC_PREFIX}${name}`, rowId, 'insert', args, { device_id: await deviceId(db), actor_id: await actorId(db) }, await nextSeq(db)); });
  await refreshPending(db);
}

/** Device-local settings (e.g. when the last backup was made): written here, NOT queued for the server. */
export async function putLocal(db: AppDB, key: string, value: unknown): Promise<void> {
  await db.settings.put({ key, value });
}
/** Removes a device-local setting (never queued). */
export async function delLocal(db: AppDB, key: string): Promise<void> {
  await db.settings.delete(key);
}
