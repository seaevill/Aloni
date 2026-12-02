// What the SERVER's answers do to this phone's database. Only this file (and repo/index.ts) may write to Dexie (ESLint W01); the sync engine calls it.
import type { AppDB, FarmTable, OutboxRow, Row } from '../db/schema';
import { isDeviceOnlyKey } from './backup';
import { fromServer } from './from-server';
import { CONFLICT_CODE, heldDismissed } from '../sync/marks';
import { RPC_PREFIX, evictFromServer, isAppendOnly, refreshPending, rowVersionKey } from './index';

export interface ServerAnswer { status: 'applied' | 'duplicate' | 'rejected'; code?: string; reason?: string; seq?: number | null }

/** The server accepted these ops (or had them already): they leave the queue. Only a stub stays (ids, table, status, seq, group: the marks and the «sent» line need those); the payload goes (ev-51), so a phone number typed once is not kept for ever. */
export async function markAcked(db: AppDB, opIds: readonly string[]): Promise<void> {
  await db.outbox.where('op_id').anyOf([...opIds]).modify({ status: 'acked', row: null });
  await refreshPending(db);
}

/** A `base` no row can ever have (server_seq starts at 1): the server refuses the update with 40001, so an update whose row version this phone does not know is CHECKED, never sent unchecked. */
export const UNMATCHABLE_BASE = -1;

/** ev-38: the server says which version each applied row has now (`seq`). This phone remembers it, and the NEXT queued update of the same row names it as its base (a phone must not conflict with itself). An append-only record has no version to keep. */
export async function noteVersions(db: AppDB, farmId: string, sent: readonly OutboxRow[], answers: ReadonlyMap<string, ServerAnswer>): Promise<void> {
  for (const o of sent) {
    const a = answers.get(o.op_id); const seq = a?.seq;
    if (a?.status === 'duplicate' && o.op === 'update' && !isAppendOnly(o.table) && typeof seq !== 'number') { await versionUnknown(db, farmId, o); continue; }   // `null` (applied before 0044) or no key at all (a 0042 server)
    if (typeof seq !== 'number' || isAppendOnly(o.table)) continue;   // an applied op of a mutable row, or a duplicate that names the version THAT op produced, comes back with a `seq`
    await db.settings.put({ key: rowVersionKey(o.table, o.row_id), value: seq });
    await db.outbox.where('farm_id').equals(farmId).and((x) => x.status === 'pending' && x.op === 'update' && x.table === o.table && x.row_id === o.row_id).modify({ base: seq });
  }
}

/** A `duplicate` answer with no number (`seq: null`: the op was applied before 0044; or no `seq` key: a 0042 server): the server had this update already, its first answer was lost, and this phone does not know what version the row has now. The server must NOT invent one (the row's current seq could include another phone's later change), and the phone must not send its next edit UNCHECKED (that would overwrite another phone's change silently). So the version becomes the unmatchable marker, the queued updates of this row go with a base that cannot match (the server refuses them, 40001: the person sees the conflict sheet with what she typed), and one full pull gives the row its real version back. A false conflict on the person's own edit, in this one legacy case, is accepted; a silent overwrite is not. */
async function versionUnknown(db: AppDB, farmId: string, o: OutboxRow): Promise<void> {
  await db.settings.put({ key: rowVersionKey(o.table, o.row_id), value: UNMATCHABLE_BASE });   // a marker, not a delete: an edit queued before the pull also carries -1 (UPDATE only: `enqueue` reads it for updates of mutable rows)
  await db.outbox.where('farm_id').equals(farmId).and((x) => x.status === 'pending' && x.op === 'update' && x.table === o.table && x.row_id === o.row_id).modify({ base: UNMATCHABLE_BASE });
  await wantFullPull(db, farmId);
}

/** Device-local: this phone holds a version for every row it has. Absent (a phone from before ev-38, or after a conflict) = the next pull starts from the beginning, so every row gets its version and a row behind the cursor is seen again. */
const RV_OK = 'rv_ok:';
export const needsFullPull = async (db: AppDB, farmId: string): Promise<boolean> => (await db.settings.get(`${RV_OK}${farmId}`)) === undefined;
export const markFullPullDone = (db: AppDB, farmId: string) => db.settings.put({ key: `${RV_OK}${farmId}`, value: true });
export const wantFullPull = (db: AppDB, farmId: string) => db.settings.delete(`${RV_OK}${farmId}`);

/** The server refused: kept, with its reason, so the screen can show it. Nothing is retried by itself (a refused op would be refused again). */
export async function markRejected(db: AppDB, answers: ReadonlyMap<string, ServerAnswer>): Promise<void> {
  for (const [opId, a] of answers) await db.outbox.update(opId, { status: 'rejected', code: a.code ?? '', reason: a.reason ?? '' });
  await refreshPending(db);
}

/**
 * The owner has seen a refused record: it leaves the list, but the op is KEPT as «dismissed» (F6). The record is still only on this phone: it keeps the «phone only» mark, a pull does not replace it,
 * and the «delete the data on this phone» guard still counts it. A refused queued server call (rpc:…) has no record on the phone, so it is simply removed.
 */
export async function dismissRejected(db: AppDB, opId: string): Promise<void> {
  const o = await db.outbox.get(opId);
  if (o !== undefined && o.status === 'rejected' && !o.table.startsWith(RPC_PREFIX)) await db.outbox.update(opId, { status: 'dismissed' });
  else await db.outbox.delete(opId);
  await refreshPending(db);
}

/** The owner explicitly gives up the phone-only version of a record: the dismissed ops of it go, and the next pull may bring the server's version back. */
export async function discardPhoneOnly(db: AppDB, rowId: string): Promise<void> {
  await db.outbox.where('status').equals('dismissed').filter((o) => o.row_id === rowId).delete();
  await refreshPending(db);
}

/**
 * Pulled rows into the local tables. A record this phone still has changes for (pending, refused, or refused and seen) is NOT overwritten: the phone's own version wins
 * until the server has answered it. Append-only records are only ever ADDED (they never change). Returns how many rows were written.
 */
export async function applyPulled(db: AppDB, farmId: string, rows: ReadonlyArray<{ table: string; row: Record<string, unknown> }>): Promise<number> {
  const mine = await db.outbox.where('farm_id').equals(farmId).toArray();
  const held = new Set(heldDismissed(mine));   // refused-then-seen records stay as they are until re-saved (and accepted) or discarded
  const open = new Set(mine.filter((o: OutboxRow) => o.status === 'pending' || (o.status === 'rejected' && o.code !== CONFLICT_CODE) || held.has(o)).map((o) => `${o.table}:${o.row_id}`));   // a refused CONFLICT does not hold the record: the server's version replaces it (the refused op keeps what was typed)
  let n = 0;
  await db.transaction('rw', db.tables, async () => {
    for (const p of rows) {
      if (p.row.farm_id !== farmId) continue;
      const { table, row: clean } = fromServer(p.table, p.row);   // the server's shape becomes the phone's shape (columns, text numbers, sign-off, instants)
      if (table === 'settings') { // an owner setting: the key is its id; this phone's own device-only keys are never replaced
        const key = clean.key;
        if (typeof key === 'string' && !isDeviceOnlyKey(key) && !open.has(`settings:${key}`)) { await db.settings.put({ key, value: clean.value }); n++; }
        continue;
      }
      const id = clean.id;
      if (typeof id !== 'string' || !db.tables.some((t) => t.name === table) || open.has(`${table}:${id}`)) continue;
      const t = db.table(table as FarmTable);
      const local = await t.get(id);
      if (isAppendOnly(table)) { if (!local) { await t.add(clean as Row); n++; } continue; }
      await t.put(local ? keepSignOffExtras(local, clean as Row) : (clean as Row)); n++;
      if (typeof p.row.server_seq === 'number') await db.settings.put({ key: rowVersionKey(table, id), value: p.row.server_seq });   // ev-38: the version this phone now holds
    }
  });
  return n;
}

/** The server has no column for the note and photo kept with an approval (display only): the same approval, pulled back, keeps what this phone already has. */
function keepSignOffExtras(local: Row, pulled: Row): Row {
  const a = local.sign_off as Record<string, unknown> | undefined; const b = pulled.sign_off as Record<string, unknown> | undefined;
  if (!a || !b || a.by !== b.by || a.on !== b.on || a.fingerprint !== b.fingerprint) return pulled;
  return { ...pulled, sign_off: { ...b, ...(a.note === undefined ? {} : { note: a.note }), ...(a.photo_id === undefined ? {} : { photo_id: a.photo_id }) } };
}

/** The weather of this farm as the server shows it (one entry per parcel: its days). Device-local, information only: replaces what this phone had, never queued, never part of a backup restore of records. */
export async function replaceWeather(db: AppDB, farmId: string, parcels: ReadonlyArray<{ parcel_id: string; days: unknown[] }>): Promise<void> {
  await db.transaction('rw', db.weather, async () => {
    await db.weather.where('farm_id').equals(farmId).delete();
    for (const p of parcels) if (typeof p.parcel_id === 'string' && Array.isArray(p.days)) await db.weather.put({ id: p.parcel_id, farm_id: farmId, parcel_id: p.parcel_id, days: p.days });
  });
}

const cursorKey = (farmId: string) => `sync_cursor:${farmId}`;
/** The pull position of this phone for one farm ({x, s, g, v} as the server hands it out; null = from the start). Device-local: never queued. */
export async function getCursor(db: AppDB, farmId: string): Promise<unknown> { return (await db.settings.get(cursorKey(farmId)))?.value ?? null; }
export async function setCursor(db: AppDB, farmId: string, cursor: unknown): Promise<void> { await db.settings.put({ key: cursorKey(farmId), value: cursor }); }

/** Device-local marker: a pull of this farm has run to its end (the server said «no more»). A cursor alone is not enough: it is also written after each page of a pull that is still going. */
export const PULL_DONE_PREFIX = 'pull_done:';
export async function markPullDone(db: AppDB, farmId: string): Promise<void> { await db.settings.put({ key: `${PULL_DONE_PREFIX}${farmId}`, value: true }); }
export async function pullDone(db: AppDB, farmId: string): Promise<boolean> { return (await db.settings.get(`${PULL_DONE_PREFIX}${farmId}`))?.value === true; }

/**
 * Worker phones (F10). After a pull `reset` the server shows a worker only her current jobs and what hangs on them. The ids seen during the full re-pull are remembered here (device-local, page by page,
 * so a reset cut short by the network is still finished later); when the re-pull is complete, `reconcileAfterReset` removes this phone's copy of what was not shown.
 */
export const RESET_SEEN_PREFIX = 'reset_seen:';
/** The tables the server scopes to a worker's own jobs (RLS of 0004/0013/0017); every other table is shown to her whole, so a missing row there means nothing. */
const JOB_SCOPED = ['jobs', 'job_plantings', 'job_spray', 'products', 'label_uses'] as const;
type Seen = Record<string, string[]>;
const seenKey = (farmId: string) => `${RESET_SEEN_PREFIX}${farmId}`;

export async function resetOpen(db: AppDB, farmId: string): Promise<boolean> { return (await db.settings.get(seenKey(farmId))) !== undefined; }
/** Starts (fresh = true: the server just said `reset`) or continues the memory of the ids a reset pull has shown. */
export async function noteResetSeen(db: AppDB, farmId: string, rows: ReadonlyArray<{ table: string; row: Record<string, unknown> }>, fresh: boolean): Promise<void> {
  const seen: Seen = fresh ? {} : ((await db.settings.get(seenKey(farmId)))?.value as Seen | undefined) ?? {};
  for (const r of rows) if (r.row.farm_id === farmId && typeof r.row.id === 'string' && (JOB_SCOPED as readonly string[]).includes(r.table)) (seen[r.table] ??= []).push(r.row.id);
  await db.settings.put({ key: seenKey(farmId), value: seen });
}
export async function clearReset(db: AppDB, farmId: string): Promise<void> { await db.settings.delete(seenKey(farmId)); }

/** Removes this phone's copy of job-scoped rows the finished reset did not show, then forgets the memory. A row stays if the phone has anything to say about it (unsent, refused, refused-and-seen), and an append-only row stays if THIS phone wrote it (it has an outbox entry): only what came from the server goes. Returns how many were removed. */
export async function reconcileAfterReset(db: AppDB, farmId: string): Promise<number> {
  const seen = ((await db.settings.get(seenKey(farmId)))?.value as Seen | undefined) ?? {};
  let removed = 0;
  await db.transaction('rw', db.tables, async () => {
    const mine = await db.outbox.where('farm_id').equals(farmId).toArray();
    const held = new Set(heldDismissed(mine));
    const open = new Set(mine.filter((o) => o.status === 'pending' || o.status === 'rejected' || held.has(o)).map((o) => `${o.table}:${o.row_id}`));
    const written = new Set(mine.map((o) => `${o.table}:${o.row_id}`));
    for (const table of JOB_SCOPED) {
      const shown = new Set(seen[table] ?? []);
      const gone = (await db.table<Row>(table).where('farm_id').equals(farmId).toArray()).map((r) => r.id).filter((id) => !shown.has(id) && !open.has(`${table}:${id}`) && !(isAppendOnly(table) && written.has(`${table}:${id}`)));
      if (gone.length) { await evictFromServer(db, table, gone); removed += gone.length; }
    }
    await clearReset(db, farmId);
  });
  return removed;
}

/**
 * A worker card was erased (ev-51): the surname and phone must not stay in older queued payloads of that worker's card. New acked ops are already stubs; an op acked BEFORE ev-51 may still carry the payload. Only this worker's two personal values are blanked, in ops of any status (waiting and refused ones keep their place:
 * they must still be sent or shown). This is targeted, never a bulk clean-up of old payloads.
 */
export async function scrubWorkerCardOps(db: AppDB, farmId: string, workerId: string): Promise<void> {
  await db.outbox.where('farm_id').equals(farmId).and((o) => o.table === 'worker_cards' && o.row != null && (o.row as { worker_id?: unknown }).worker_id === workerId)
    .modify((o) => { o.row = { ...(o.row as Record<string, unknown>), surname: null, phone: null }; });
}
