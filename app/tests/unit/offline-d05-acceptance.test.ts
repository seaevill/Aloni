import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import { AppDB, type Row } from '../../src/db/schema';
import { makeBackup } from '../../src/repo/backup';
import { pendingCount, put, putMany } from '../../src/repo';
import { getCursor } from '../../src/repo/sync-apply';
import { pull, push, syncOnce, type PullAnswer, type Transport } from '../../src/sync/engine';
import { createRunner } from '../../src/sync/run';
import { TEST_FARM_ID as FA, newDb } from '../helpers/factories';

// ev-56 (second audit A04, D-05): offline acceptance. SYNTHETIC data only (fictional farms, fictional parcels). The tests use the REAL engine, outbox and runner on fake-indexeddb against an
// in-memory stand-in for ONE account's server: one effect per op_id, and a row-level-security rule (an account may only write farms it belongs to).
// Each test asserts a guarantee: no record lost, none applied twice, nothing sent under the wrong account.
const FB = '22222222-2222-4222-8222-222222222222';
const parcel = (id: string, farm = FA, extra: Record<string, unknown> = {}): Row => ({ id, farm_id: farm, name: id, area_str: '0.5', ...extra });

/** One account's server. `farms` = the farms this account belongs to (RLS). `effects` = the op_ids that really changed something, in order. */
class Account {
  effects: string[] = []; wire: Array<Record<string, unknown>> = []; calls = 0;
  /** Calls (1-based) on which the server APPLIES the batch and then the answer is lost (the signal drops on the way back). */
  loseAnswerOn = new Set<number>();
  /** Calls (1-based) on which the signal drops BEFORE the server saw anything. */
  dropBeforeOn = new Set<number>();
  shuffle = false;
  constructor(readonly farms: readonly string[]) {}
  transport(over: Partial<Transport> = {}): Transport {
    return {
      applyOps: async (ops) => {
        this.calls += 1;
        if (this.dropBeforeOn.has(this.calls)) throw new Error('signal lost');
        this.wire.push(...ops);
        const answers = ops.map((o) => {
          const id = String(o.op_id);
          if (!this.farms.includes(String(o.farm_id))) return { op_id: id, status: 'rejected' as const, code: '42501', reason: 'new row violates row-level security policy' };
          if (this.effects.includes(id)) return { op_id: id, status: 'duplicate' as const };
          this.effects.push(id);
          return { op_id: id, status: 'applied' as const };
        });
        if (this.loseAnswerOn.has(this.calls)) throw new Error('signal lost after the server applied the batch');
        return this.shuffle ? [...answers].reverse() : answers;
      },
      pull: async () => ({ rows: [], more: false, reset: false, cursor: { x: '1', s: 1, g: 'g1', v: 'owner' } }),
      rpc: async () => ({ ok: true }),
      ...over,
    };
  }
}
const statuses = async (db: AppDB, farm: string) => (await db.outbox.where('farm_id').equals(farm).toArray()).map((o) => o.status);
const writeMany = async (db: AppDB, n: number, farm = FA, prefix = 'p') => { for (let i = 0; i < n; i += 1) await putMany(db, [{ table: 'parcels', row: parcel(`${prefix}${String(i).padStart(3, '0')}`, farm), op: 'insert' }]); };

describe('D-05 signal lost in the middle of a sync', () => {
  it('batch 1 arrives, the signal drops before batch 2: batch 1 stays sent, batch 2 stays pending, and the next round sends ONLY batch 2, in writing order', async () => {
    const db = await newDb(); const srv = new Account([FA]);
    await writeMany(db, 60);                                          // 60 separate records = 2 batches (50 + 10)
    srv.dropBeforeOn.add(2);
    await expect(push(db, srv.transport(), FA)).rejects.toThrow('signal lost');
    expect(srv.effects).toHaveLength(50);
    expect(await pendingCount(db)).toBe(10);                          // nothing lost, nothing marked sent that the server never saw
    expect(await db.parcels.count()).toBe(60);
    const second = await push(db, srv.transport(), FA);
    expect(second).toEqual({ sent: 10, rejected: 0 });
    expect(srv.effects).toHaveLength(60);
    expect(new Set(srv.effects).size).toBe(60);                       // no op applied twice
    expect(srv.wire.map((o) => o.row_id)).toEqual(Array.from({ length: 60 }, (_, i) => `p${String(i).padStart(3, '0')}`));   // each sent once, in the order written
  });

  it('the server APPLIED the batch but the answer was lost: the records stay pending, the retry is answered «duplicate», and the server holds each record exactly once', async () => {
    const db = await newDb(); const srv = new Account([FA]);
    await writeMany(db, 3);
    srv.loseAnswerOn.add(1);
    await expect(push(db, srv.transport(), FA)).rejects.toThrow('after the server applied');
    expect(await statuses(db, FA)).toEqual(['pending', 'pending', 'pending']);   // the phone cannot know: it must keep them
    expect(await push(db, srv.transport(), FA)).toEqual({ sent: 3, rejected: 0 });
    expect(await statuses(db, FA)).toEqual(['acked', 'acked', 'acked']);
    expect(srv.effects).toHaveLength(3);                              // not 6
    expect(await push(db, srv.transport(), FA)).toEqual({ sent: 0, rejected: 0 });   // and a third round has nothing left to say
  });

  it('the signal drops between the push and the pull: what was sent is not sent again, and the pull is simply done on the next round', async () => {
    const db = await newDb(); const srv = new Account([FA]);
    await writeMany(db, 2);
    await expect(syncOnce(db, srv.transport({ pull: async () => { throw new Error('signal lost'); } }), FA)).rejects.toThrow('signal lost');
    expect(await statuses(db, FA)).toEqual(['acked', 'acked']);
    expect(await getCursor(db, FA)).toBeNull();                       // the phone did not pretend to have pulled
    expect(await syncOnce(db, srv.transport(), FA)).toMatchObject({ sent: 0, rejected: 0 });
    expect(srv.effects).toHaveLength(2);
    expect(await getCursor(db, FA)).toMatchObject({ g: 'g1' });
  });
});

describe('D-05 the app is closed in the middle of a sync, and opened again', () => {
  /** The phone «dies»: the database is closed under the running round, exactly as when the app is killed. Opens the same stored database again. */
  const reopen = async (db: AppDB): Promise<AppDB> => { const name = db.name; db.close(); const again = new AppDB(name); await again.open(); return again; };

  it('killed after the server applied the batch and before the phone wrote «sent»: after the restart the records are still queued, go again once, and the server counts each once', async () => {
    const first = await newDb(); const srv = new Account([FA]);
    await writeMany(first, 3);
    const real = srv.transport();
    const dying: Transport = { ...real, applyOps: async (ops) => { await real.applyOps(ops); first.close(); throw new Error('app killed'); } };
    await expect(push(first, dying, FA)).rejects.toThrow();
    expect(srv.effects).toHaveLength(3);
    const db = await reopen(first);
    expect(await statuses(db, FA)).toEqual(['pending', 'pending', 'pending']);   // the outbox survived the restart
    expect(await db.parcels.count()).toBe(3);
    expect(await push(db, srv.transport(), FA)).toEqual({ sent: 3, rejected: 0 });
    expect(await statuses(db, FA)).toEqual(['acked', 'acked', 'acked']);
    expect(srv.effects).toHaveLength(3);
    // a record written after the restart goes AFTER the ones written before it (the counter is stored on the phone)
    await writeMany(db, 1, FA, 'later');
    await push(db, srv.transport(), FA);
    expect(srv.wire.at(-1)?.row_id).toBe('later000');
    db.close();
  });

  it('killed in the middle of a pull: the cursor of the last COMPLETE page is kept, the next start continues from it, and every pulled record is there exactly once', async () => {
    const first = await newDb();
    const answer = (rows: Row[], more: boolean, s: number): PullAnswer => ({ rows: rows.map((row) => ({ table: 'parcels', x: '1', seq: s, row })), more, reset: false, cursor: { x: '1', s, g: 'g1', v: 'owner' } });
    const page1 = answer([parcel('s1'), parcel('s2')], true, 2);
    const dying: Transport = { applyOps: async () => [], rpc: async () => ({ ok: true }), pull: async (_f, cursor) => { if (cursor === null) return page1; first.close(); throw new Error('app killed'); } };
    await expect(pull(first, dying, FA)).rejects.toThrow();
    const db = await reopen(first);
    expect(await getCursor(db, FA)).toEqual(page1.cursor);            // page 1 is in and remembered
    expect((await db.parcels.toArray()).map((p) => p.id).sort()).toEqual(['s1', 's2']);
    const asked: unknown[] = [];
    const resumed: Transport = { applyOps: async () => [], rpc: async () => ({ ok: true }), pull: async (_f, cursor) => { asked.push(cursor); return answer([parcel('s3')], false, 3); } };
    await pull(db, resumed, FA);
    expect(asked).toEqual([page1.cursor]);                            // it did not start over
    expect((await db.parcels.toArray()).map((p) => p.id).sort()).toEqual(['s1', 's2', 's3']);
    db.close();
  });

  it('the server sends the page again (the phone died before it saved the cursor): the records are not doubled and a change still waiting on the phone is not overwritten', async () => {
    const db = await newDb();
    const page: PullAnswer = { rows: [parcel('d1'), parcel('d2', FA, { name: 'server name' })].map((row) => ({ table: 'parcels', x: '1', seq: 1, row })), more: false, reset: false, cursor: { x: '1', s: 2, g: 'g1', v: 'owner' } };
    const tr: Transport = { applyOps: async () => [], rpc: async () => ({ ok: true }), pull: async () => page };
    await pull(db, tr, FA);
    await put(db, 'parcels', parcel('d2', FA, { name: 'edited offline' }));      // the owner edits while offline
    await pull(db, tr, FA); await pull(db, tr, FA);                   // the same page, twice more
    expect(await db.parcels.count()).toBe(2);
    expect((await db.parcels.get('d2'))?.name).toBe('edited offline');
    expect(await pendingCount(db)).toBe(1);
  });
});

describe('D-05 answers out of order, answers twice, a batch delivered twice', () => {
  it('answers in the opposite order, a repeated answer and an answer for an op that was never sent: each record is settled by ITS op_id, and the stranger changes nothing', async () => {
    const db = await newDb(); const srv = new Account([FA]);
    await writeMany(db, 3);
    const ids = (await db.outbox.toArray()).map((o) => o.op_id);
    await putMany(db, [{ table: 'parcels', row: parcel('unsent-yet'), op: 'insert' }]);
    const stray = (await db.outbox.toArray()).find((o) => o.row_id === 'unsent-yet')!;
    await db.outbox.update(stray.op_id, { farm_id: FB });             // a pending op of ANOTHER farm: it is not part of this round
    const tr = srv.transport({ applyOps: async (ops) => { const a = ops.map((o) => ({ op_id: String(o.op_id), status: 'applied' as const })).reverse(); return [...a, a[0]!, { op_id: stray.op_id, status: 'applied' as const }]; } });
    expect(await push(db, tr, FA)).toEqual({ sent: 3, rejected: 0 });
    expect(await Promise.all(ids.map(async (id) => (await db.outbox.get(id))?.status))).toEqual(['acked', 'acked', 'acked']);
    expect((await db.outbox.get(stray.op_id))?.status).toBe('pending');   // an answer for something that was not asked is not believed
  });

  it('the answers come back in a shuffled order and the batch is cut in two by the 50-op limit: every record is still settled once', async () => {
    const db = await newDb(); const srv = new Account([FA]); srv.shuffle = true;
    await writeMany(db, 70);
    expect(await push(db, srv.transport(), FA)).toEqual({ sent: 70, rejected: 0 });
    expect(new Set(srv.effects).size).toBe(70);
    expect((await statuses(db, FA)).every((s) => s === 'acked')).toBe(true);
  });
});

describe('D-05 a switched account: pending records go to the RIGHT account and nowhere else', () => {
  /** One phone, two accounts. `signedIn` says whose session is on the phone; the runner builds the transport from it, as the app does. */
  const phone = (db: AppDB, accounts: Record<string, Account>) => {
    const state = { who: 'A' as string | undefined, farm: FA };
    const run = createRunner({ db, transport: async () => (state.who ? accounts[state.who]!.transport() : undefined), farm: () => state.farm, online: () => true, changed: () => undefined });
    return { state, run };
  };

  it('A writes offline, the phone is then used by B (another farm): B\'s server never sees A\'s records, they stay pending, and when A signs in again they reach A\'s server once', async () => {
    const db = await newDb();
    const A = new Account([FA]); const B = new Account([FB]);
    const { state, run } = phone(db, { A, B });
    await writeMany(db, 2, FA, 'a');                                   // A's two records, written without signal
    await writeMany(db, 1, FB, 'b');                                   // and one record of the farm B works on
    state.who = undefined; expect(await run.tick()).toBe('skipped');   // signed out between the two accounts: nothing leaves the phone
    expect(A.wire.length + B.wire.length).toBe(0);
    state.who = 'B'; state.farm = FB;
    expect(await run.tick()).toBe('ok');
    expect(B.wire.map((o) => o.farm_id)).toEqual([FB]);               // only B's own record went to B's server
    expect(B.wire.every((o) => B.farms.includes(String(o.farm_id)))).toBe(true);
    expect(await statuses(db, FA)).toEqual(['pending', 'pending']);   // A's records: not sent, not refused, not lost
    expect(await db.parcels.where('farm_id').equals(FA).count()).toBe(2);
    state.who = 'A'; state.farm = FA;
    expect(await run.tick()).toBe('ok');
    expect(A.wire.map((o) => o.row_id)).toEqual(['a000', 'a001']);
    expect(A.effects).toHaveLength(2);
    expect(await statuses(db, FA)).toEqual(['acked', 'acked']);
    expect(await statuses(db, FB)).toEqual(['acked']);
  });

  it('the pull position belongs to a farm: farm B starts from the beginning even when the phone holds a cursor of farm A, and A\'s cursor is not changed by it', async () => {
    const db = await newDb();
    const asked: Array<[string, unknown]> = [];
    const tr: Transport = { applyOps: async () => [], rpc: async () => ({ ok: true }), pull: async (farm, cursor) => { asked.push([farm, cursor]); return { rows: [], more: false, reset: false, cursor: { x: '1', s: farm === FA ? 7 : 3, g: 'g1', v: 'owner' } }; } };
    await pull(db, tr, FA);
    await pull(db, tr, FB);
    await pull(db, tr, FA);
    expect(asked).toEqual([[FA, null], [FB, null], [FA, { x: '1', s: 7, g: 'g1', v: 'owner' }]]);
    expect(await getCursor(db, FB)).toMatchObject({ s: 3 });
  });

  it('a backup of one farm never carries another farm\'s records, photos or queued changes (so a restore cannot put them under the wrong account)', async () => {
    const db = await newDb();
    await put(db, 'parcels', parcel('mine', FA));
    await put(db, 'parcels', parcel('theirs', FB));
    await put(db, 'media', { id: 'ph-b', farm_id: FB, sha256: 'x', mime: 'image/jpeg', data: new ArrayBuffer(1), width: 1, height: 1, bytes: 1, created_at: '2026-12-02T08:00:00Z' }, 'insert');
    const b = await makeBackup(db, { id: FA, name: 'Fictional farm A' }, 'test');
    expect(b.tables.parcels.map((p) => p.id)).toEqual(['mine']);
    expect(b.media).toEqual([]);
    expect(JSON.stringify(b)).not.toContain(FB);
  });
});
