import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import type { Row } from '../../src/db/schema';
import { putMany } from '../../src/repo';
import { UNMATCHABLE_BASE, applyPulled, dismissRejected } from '../../src/repo/sync-apply';
import { isDeviceOnlyKey } from '../../src/repo/backup';
import { batches, pull, push, syncOnce, toWire, type PullAnswer, type Transport } from '../../src/sync/engine';
import { recordMarks } from '../../src/sync/marks';
import { explainRejection } from '../../src/sync/rejection';
import { TEST_FARM_ID as F, newDb } from '../helpers/factories';

// ev-38 PR C: the phone half of the row-version check (server side: migration 0044, PR #973). The phone keeps the server_seq of every mutable row it pulled or had applied (device-local `rv:<table>:<id>`), sends it as `base` with an UPDATE, chains several edits of one row through the `seq` the server answers, and shows a 40001 «conflict» as a refusal.
const CURSOR = { x: '1', s: 1, g: 'g1', v: 'owner' };
const parcel = (id: string, extra: Record<string, unknown> = {}): Row => ({ id, farm_id: F, name: id, area_str: '0.5', ...extra });
const pulled = (table: string, row: Row, seq: number): PullAnswer => ({ rows: [{ table, x: '1', seq, row: { ...row, server_seq: seq } }], more: false, reset: false, cursor: CURSOR });
const rv = async (db: Awaited<ReturnType<typeof newDb>>, table: string, id: string) => (await db.settings.get(`rv:${table}:${id}`))?.value;
/** A server that behaves like 0044: it keeps one version per row, refuses an update whose `base` is not the row's version (40001), and answers `seq`. An op with no `base` is applied as before. */
function server044(versions: Map<string, number>, pullAnswer?: () => PullAnswer, legacy?: 'null' | 'absent') {
  const sent: Array<Record<string, unknown>[]> = []; const pulls: unknown[] = []; const seen = new Map<string, number>();
  const t: Transport & { sent: typeof sent; pulls: unknown[] } = {
    sent, pulls,
    applyOps: async (ops) => { sent.push(ops.map((o) => ({ ...o }))); return ops.map((o) => {
      if (seen.has(String(o.op_id))) return { op_id: String(o.op_id), status: 'duplicate' as const, ...(legacy === 'absent' ? {} : { seq: legacy === 'null' ? null : seen.get(String(o.op_id)) }) };   // 0044: `duplicate` carries the seq THAT op produced; null = applied before 0044; no key = a 0042 server
      const key = `${o.table}:${o.row_id}`; const cur = versions.get(key);
      if (o.op === 'update' && o.base !== undefined && cur !== undefined && o.base !== cur) return { op_id: String(o.op_id), status: 'rejected' as const, code: '40001', reason: `conflict: this record was changed on another phone after the version you saw (you saw ${o.base}, now ${cur}): your change was NOT saved` };
      const seq = Math.max(0, ...versions.values()) + 1; versions.set(key, seq); seen.set(String(o.op_id), seq);
      return { op_id: String(o.op_id), status: 'applied' as const, seq };
    }); },
    pull: async (_f, c) => { pulls.push(c); return pullAnswer ? pullAnswer() : { rows: [], more: false, reset: false, cursor: CURSOR }; },
    rpc: async () => ({ ok: true }),
  };
  return t;
}

describe('ev-38 C: the phone keeps the version of each row', () => {
  it('a pulled mutable row stores its server_seq on this phone only; an append-only row stores none', async () => {
    const db = await newDb();
    await applyPulled(db, F, [{ table: 'parcels', row: { ...parcel('p1'), server_seq: 7 } }, { table: 'job_harvest', row: { id: 'h1', farm_id: F, server_seq: 9 } }]);
    expect(await rv(db, 'parcels', 'p1')).toBe(7);
    expect(await rv(db, 'job_harvest', 'h1')).toBeUndefined();
    expect(isDeviceOnlyKey('rv:parcels:p1')).toBe(true);        // never in a backup, never queued
    expect((await db.parcels.get('p1'))).not.toHaveProperty('server_seq');
  });
  it('a row this phone still has changes for keeps its old version (the phone content is still based on it)', async () => {
    const db = await newDb();
    await applyPulled(db, F, [{ table: 'parcels', row: { ...parcel('p1'), server_seq: 7 } }]);
    await putMany(db, [{ table: 'parcels', row: parcel('p1', { name: 'mine' }) }]);
    await applyPulled(db, F, [{ table: 'parcels', row: { ...parcel('p1', { name: 'theirs' }), server_seq: 8 } }]);
    expect(await rv(db, 'parcels', 'p1')).toBe(7);
  });
});

describe('ev-38 C: `base` goes out only with an update of a mutable row', () => {
  it('update of a pulled parcel carries base = its version; an insert, an unversioned row, append-only, a setting and a queued call carry none', async () => {
    const db = await newDb();
    await applyPulled(db, F, [{ table: 'parcels', row: { ...parcel('p1'), server_seq: 7 } }]);
    await putMany(db, [{ table: 'parcels', row: parcel('p1', { name: 'new' }) }]);
    await putMany(db, [{ table: 'parcels', row: parcel('p2'), op: 'insert' }]);
    await putMany(db, [{ table: 'parcels', row: parcel('p3', { name: 'never pulled' }) }]);
    await putMany(db, [{ table: 'job_harvest', row: { id: 'h1', farm_id: F, planting_id: 'x', crates_str: '3' }, op: 'insert' }]);
    await db.settings.put({ key: 'rv:job_harvest:h1', value: 5 });    // even a stray version never makes an append-only op carry base
    const wire = Object.fromEntries((await db.outbox.toArray()).map((o) => [o.row_id, toWire(o)]));
    expect(wire.p1).toMatchObject({ op: 'update', base: 7 });
    for (const id of ['p2', 'p3', 'h1']) expect(wire[id]).not.toHaveProperty('base');
  });
  it('with no version known the wire op is exactly the old one (compatibility with the server as it is today)', async () => {
    const db = await newDb();
    await putMany(db, [{ table: 'parcels', row: parcel('p9') }]);
    const o = (await db.outbox.toArray())[0]!;
    expect(Object.keys(toWire(o)).sort()).toEqual(['actor_id', 'at', 'device_id', 'farm_id', 'op', 'op_id', 'row', 'row_id', 'table']);
  });
});

describe('ev-38 C: several edits of one row', () => {
  it('batches never put two ops of one row into the same call, and keep their order', async () => {
    const db = await newDb();
    await applyPulled(db, F, [{ table: 'parcels', row: { ...parcel('p1'), server_seq: 7 } }]);
    await putMany(db, [{ table: 'parcels', row: parcel('p1', { name: 'one' }) }]);
    await putMany(db, [{ table: 'parcels', row: parcel('p1', { name: 'two' }) }]);
    await putMany(db, [{ table: 'parcels', row: parcel('p2'), op: 'insert' }]);
    expect(batches(await db.outbox.toArray()).map((b) => b.map((o) => `${o.row_id}:${(o.row as Row).name}`))).toEqual([['p1:one'], ['p1:two', 'p2:p2']]);
  });
  it('the first edit carries base, the second the seq the server answered for the first: a phone never conflicts with itself', async () => {
    const db = await newDb();
    const versions = new Map([['parcels:p1', 7]]);
    await applyPulled(db, F, [{ table: 'parcels', row: { ...parcel('p1'), server_seq: 7 } }]);
    await putMany(db, [{ table: 'parcels', row: parcel('p1', { name: 'one' }) }]);
    await putMany(db, [{ table: 'parcels', row: parcel('p1', { name: 'two' }) }]);
    const tr = server044(versions);
    expect(await push(db, tr, F)).toEqual({ sent: 2, rejected: 0 });
    expect(tr.sent.map((c) => c.map((o) => o.base))).toEqual([[7], [8]]);
    expect(await rv(db, 'parcels', 'p1')).toBe(9);
  });
  it('an insert followed by an update of the same new row: the update carries the seq of the insert', async () => {
    const db = await newDb();
    await putMany(db, [{ table: 'parcels', row: parcel('n1'), op: 'insert' }]);
    await putMany(db, [{ table: 'parcels', row: parcel('n1', { name: 'edited' }) }]);
    const tr = server044(new Map());
    expect(await push(db, tr, F)).toEqual({ sent: 2, rejected: 0 });
    expect(tr.sent.map((c) => c.map((o) => o.base))).toEqual([[undefined], [1]]);
  });
});

describe('ev-38 C: a refusal for conflict', () => {
  const setup = async () => {
    const db = await newDb();
    const versions = new Map([['parcels:p1', 7]]);
    await applyPulled(db, F, [{ table: 'parcels', row: { ...parcel('p1', { name: 'old' }), server_seq: 7 } }]);
    await putMany(db, [{ table: 'parcels', row: parcel('p1', { name: 'phone B' }) }]);
    versions.set('parcels:p1', 8);                                      // another phone changed it meanwhile
    return { db, versions };
  };
  it('is the existing refused mark with plain words, never «sent»; the record and the op stay', async () => {
    const { db, versions } = await setup();
    expect(await push(db, server044(versions), F)).toEqual({ sent: 0, rejected: 1 });
    const op = (await db.outbox.toArray())[0]!;
    expect(op).toMatchObject({ status: 'rejected', code: '40001' });
    expect(recordMarks([op]).get('p1')).toBe('rejected');
    expect(op.row).toMatchObject({ name: 'phone B' });                  // what the person typed is kept
    expect(explainRejection('parcels', op.reason, op.code)).toMatchObject({ why: 'rejected.why.conflict', fix: 'rejected.fix.conflict' });
    expect(explainRejection('parcels', 'group rolled back: conflict: x', '40001').why).toBe('rejected.why.conflict');
    expect(explainRejection('parcels', 'something else', '23514').why).toBe('rejected.why.unknown');
  });
  it('the next round brings the server\'s version back (a full pull), the person sees the truth and can redo the change, which is then accepted', async () => {
    const { db, versions } = await setup();
    const theirs = parcel('p1', { name: 'phone A' });
    const tr = server044(versions, () => pulled('parcels', theirs, 8));
    await syncOnce(db, tr, F);
    expect(tr.pulls).toEqual([null]);                                   // a conflict makes the next pull start from the beginning: the row may be behind the cursor
    expect((await db.parcels.get('p1'))?.name).toBe('phone A');
    expect(await rv(db, 'parcels', 'p1')).toBe(8);
    await dismissRejected(db, (await db.outbox.toArray())[0]!.op_id);
    expect(recordMarks(await db.outbox.toArray()).has('p1')).toBe(false);   // a seen conflict does not leave a «phone only» mark: the phone shows the server's version
    await putMany(db, [{ table: 'parcels', row: parcel('p1', { name: 'phone B again' }) }]);
    expect(await push(db, tr, F)).toEqual({ sent: 1, rejected: 0 });
  });
});

describe('ev-38 C: an answer lost on the way (a phone must not conflict with itself, and must never overwrite another phone)', () => {
  const lose = (tr: Transport): Transport => ({ ...tr, applyOps: async (ops) => { await tr.applyOps(ops); throw new Error('network lost'); } });
  const setup = async (legacy?: 'null' | 'absent') => {
    const db = await newDb(); const versions = new Map([['parcels:p1', 7]]);
    await applyPulled(db, F, [{ table: 'parcels', row: { ...parcel('p1'), server_seq: 7 } }]);
    const tr = server044(versions, () => pulled('parcels', parcel('p1', { name: 'one' }), 8), legacy);
    await putMany(db, [{ table: 'parcels', row: parcel('p1', { name: 'one' }) }]);          // edit A
    await expect(push(db, lose(tr), F)).rejects.toThrow('network lost');                      // A is applied on the server (7 -> 8), the answer never arrives
    await putMany(db, [{ table: 'parcels', row: parcel('p1', { name: 'two' }) }]);          // edit B, queued while the phone still believes the row is at 7
    return { db, tr, versions };
  };
  it('duplicate WITH a number is used like applied: that is the row\'s version, B carries it and is accepted', async () => {
    const { db, tr } = await setup();
    expect(await push(db, tr, F)).toEqual({ sent: 2, rejected: 0 });
    expect(tr.sent.map((c) => c.map((o) => o.base))).toEqual([[7], [7], [8]]);               // the lost call, A again (duplicate, seq 8), B with base 8
    expect((await db.outbox.toArray()).map((o) => o.status)).toEqual(['acked', 'acked']);
  });
  it('...and if another phone changed the row meanwhile, B is refused, never applied over it', async () => {
    const { db, tr, versions } = await setup();
    versions.set('parcels:p1', 9);                                                              // another phone's change after A
    expect(await push(db, tr, F)).toEqual({ sent: 1, rejected: 1 });
    expect((await db.outbox.toArray()).find((o) => o.status === 'rejected')).toMatchObject({ code: '40001' });
  });
  for (const legacy of ['null', 'absent'] as const) {
    it(`duplicate with ${legacy === 'null' ? 'seq: null (applied before 0044)' : 'no seq key (a 0042 server)'}: the version is unknown, so B is sent with a base that cannot match and is REFUSED (never unchecked); one full pull follows`, async () => {
      const { db, tr } = await setup(legacy);
      await syncOnce(db, tr, F);
      expect(tr.sent.map((c) => c.map((o) => o.base))).toEqual([[7], [7], [UNMATCHABLE_BASE]]);
      expect((await db.outbox.toArray()).find((o) => o.status === 'rejected')).toMatchObject({ code: '40001' });
      expect(tr.pulls).toEqual([null]);                                                           // the refusal and the unknown version both ask for a full pull
      expect(await rv(db, 'parcels', 'p1')).toBe(8);                                              // the pull gave the row its real version back
    });
    it(`${legacy}: even when another phone has changed the row since, B is refused and nothing is overwritten`, async () => {
      const { db, tr, versions } = await setup(legacy);
      versions.set('parcels:p1', 9);
      expect(await push(db, tr, F)).toEqual({ sent: 1, rejected: 1 });
    });
  }
  for (const legacy of ['null', 'absent'] as const) {
    it(`${legacy}: an edit queued AFTER the unknown duplicate, before the pull, also carries the unmatchable base; after the pull the next edit carries the real version`, async () => {
      const db = await newDb(); const versions = new Map([['parcels:p1', 7]]); const edit = (name: string) => putMany(db, [{ table: 'parcels', row: parcel('p1', { name }) }]);
      await applyPulled(db, F, [{ table: 'parcels', row: { ...parcel('p1'), server_seq: 7 } }]);
      const tr = server044(versions, () => pulled('parcels', parcel('p1', { name: 'one' }), 8), legacy);
      await edit('one'); await expect(push(db, lose(tr), F)).rejects.toThrow('network lost');   // A applied (7 -> 8), answer lost
      await push(db, tr, F);                                                                      // A again: duplicate with no number; nothing else is queued yet
      expect(await rv(db, 'parcels', 'p1')).toBe(UNMATCHABLE_BASE);                               // kept as a marker, not deleted
      await edit('offline edit');                                                                 // queued before the pull (e.g. offline)
      expect((await db.outbox.toArray()).find((o) => o.status === 'pending')).toMatchObject({ base: UNMATCHABLE_BASE });
      await pull(db, tr, F); expect(await rv(db, 'parcels', 'p1')).toBe(UNMATCHABLE_BASE);        // a row with a pending op is not overwritten by a pull: it stays checked
      await syncOnce(db, tr, F); expect(tr.sent.flat().at(-1)).toMatchObject({ base: UNMATCHABLE_BASE });   // an UPDATE with -1: refused, never applied unchecked
      expect((await db.outbox.toArray()).find((o) => o.status === 'rejected')).toMatchObject({ code: '40001' });
      expect(await rv(db, 'parcels', 'p1')).toBe(8);                                              // a refused conflict does not hold the record: the full pull gives the real version
      await edit('after pull'); expect((await db.outbox.toArray()).find((o) => o.status === 'pending')).toMatchObject({ base: 8 });
    });
  }
  it('the unknown-version rule touches only updates of that one row: an edit of another row keeps its base', async () => {
    const { db, tr, versions } = await setup('null');
    versions.set('parcels:p2', 3); await applyPulled(db, F, [{ table: 'parcels', row: { ...parcel('p2'), server_seq: 3 } }]);
    await putMany(db, [{ table: 'parcels', row: parcel('p2', { name: 'other' }) }]);
    await push(db, tr, F);
    expect(tr.sent.flat().filter((o) => o.row_id === 'p2').map((o) => o.base)).toEqual([3]);
  });
  it('the version is real again after the pull: the next edit is checked normally', async () => {
    const { db, tr } = await setup();
    await syncOnce(db, tr, F);
    await putMany(db, [{ table: 'parcels', row: parcel('p1', { name: 'three' }) }]);
    expect((await db.outbox.toArray()).find((o) => o.status === 'pending')).toMatchObject({ base: expect.any(Number) });
  });
});

describe('ev-38 C: phones that already hold rows', () => {
  it('the first pull after this update starts from the beginning once, so every row gets its version; then the cursor is used again', async () => {
    const db = await newDb();
    await db.settings.put({ key: `sync_cursor:${F}`, value: CURSOR });
    const tr = server044(new Map(), () => pulled('parcels', parcel('p1'), 3));
    await pull(db, tr, F); await pull(db, tr, F);
    expect(tr.pulls).toEqual([null, CURSOR]);
    expect(await rv(db, 'parcels', 'p1')).toBe(3);
  });
});
