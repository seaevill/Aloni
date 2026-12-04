import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import { AppDB, type OutboxRow, type Row } from '../../src/db/schema';
import { putMany, putRpc } from '../../src/repo';
import { dismissRejected } from '../../src/repo/sync-apply';
import { STUCK_AFTER, batches, pull, push, syncOnce, toWire, type PullAnswer, type Transport } from '../../src/sync/engine';
import { httpTransport } from '../../src/sync/http';
import { queuedKey } from '../../src/ui/states';
import { TEST_FARM_ID as F, newDb } from '../helpers/factories';

const parcel = (id: string, extra: Record<string, unknown> = {}): Row => ({ id, farm_id: F, name: id, area_str: '0.5', ...extra });
type Answer = { op_id: string; status: 'applied' | 'duplicate' | 'rejected'; code?: string; reason?: string };
const accept = (ops: readonly Record<string, unknown>[]): Answer[] => ops.map((o) => ({ op_id: String(o.op_id), status: 'applied' }));
const server = (over: Partial<Transport> = {}): Transport & { sent: Array<readonly Record<string, unknown>[]> } => {
  const sent: Array<readonly Record<string, unknown>[]> = [];
  return { sent, applyOps: async (ops) => { sent.push(ops); return accept(ops); }, pull: async () => ({ rows: [], more: false, reset: false, cursor: { x: '1', s: 1, g: 'g1', v: 'owner' } }), rpc: async () => ({ ok: true }), ...over };
};
const outbox = (id: string, at: string, group?: string): OutboxRow => ({ op_id: id, farm_id: F, table: 'parcels', row_id: id, op: 'insert', row: {}, device_id: 'd', actor_id: 'a', at, status: 'pending', ...(group ? { group_id: group, group_size: 2 } : {}) });

describe('the outbox goes to the server', () => {
  it('one phone transaction becomes one group on the wire; a single write has no group', async () => {
    const db = await newDb();
    await putMany(db, [{ table: 'parcels', row: parcel('a'), op: 'insert' }, { table: 'parcels', row: parcel('b'), op: 'insert' }]);
    await putMany(db, [{ table: 'parcels', row: parcel('c'), op: 'insert' }]);
    const wire = (await db.outbox.toArray()).map(toWire);
    const [a, b, c] = ['a', 'b', 'c'].map((id) => wire.find((w) => w.row_id === id)!);
    expect(a.group_id).toBeTruthy(); expect(a.group_id).toBe(b.group_id); expect(a.group_size).toBe(2); expect(b.group_size).toBe(2);
    expect(c.group_id).toBeUndefined();
  });

  it('batches keep writing order and never split a group', () => {
    const ops = [outbox('1', '2026-11-20T10:00:01Z', 'g'), outbox('2', '2026-11-20T10:00:02Z', 'g'), outbox('3', '2026-11-20T10:00:00Z')];
    expect(batches(ops).map((b) => b.map((o) => o.op_id))).toEqual([['3', '1', '2']]);
    const many = Array.from({ length: 60 }, (_, i) => outbox(`g${i}`, `2026-11-20T10:00:${String(i).padStart(2, '0')}Z`, 'big'));
    const out = batches([outbox('x', '2026-11-20T09:00:00Z'), ...many]);
    expect(out.map((b) => b.length)).toEqual([1, 60]); // the 60-op group is sent whole in its own call, never cut in two
  });

  it('accepted and already-known ops leave the queue; a refusal stays, with its reason, and is shown until dismissed', async () => {
    const db = await newDb();
    await putMany(db, [{ table: 'parcels', row: parcel('p1'), op: 'insert' }]); await putMany(db, [{ table: 'parcels', row: parcel('p2'), op: 'insert' }]); await putMany(db, [{ table: 'parcels', row: parcel('p3'), op: 'insert' }]);
    const ids = new Map((await db.outbox.toArray()).map((o) => [o.row_id, o.op_id]));
    const tr = server({ applyOps: async () => [{ op_id: ids.get('p1')!, status: 'applied' }, { op_id: ids.get('p2')!, status: 'duplicate' }, { op_id: ids.get('p3')!, status: 'rejected', code: '42501', reason: 'column created_by is set by the server' }] });
    expect(await push(db, tr, F)).toEqual({ sent: 2, rejected: 1 });
    const by = new Map((await db.outbox.toArray()).map((o) => [o.row_id, o]));
    expect([by.get('p1')!.status, by.get('p2')!.status, by.get('p3')!.status]).toEqual(['acked', 'acked', 'rejected']);
    expect(by.get('p3')).toMatchObject({ code: '42501', reason: 'column created_by is set by the server' });
    expect(await db.parcels.get('p3')).toBeTruthy(); // the record itself stays on the phone
    expect(await push(db, tr, F)).toEqual({ sent: 0, rejected: 0 }); // a refused op is not retried by itself
    await dismissRejected(db, ids.get('p3')!);
    expect((await db.outbox.get(ids.get('p3')!))?.status).toBe('dismissed'); // kept: the record is still only on the phone (F6)
  });

  // q-2v (bekçi #1130 NIT 1): `dismissRejected` may delete only what it is for: a refused queued server call (rpc:…, no record on the phone) or an op that is already gone. A pending or acked op is NOT its business:
  // deleting a pending one loses an unsent record, deleting an acked one drops the phone's proof that the server took it. Today only Rejected.tsx calls it, on refused ops, so this is safe by construction rather than by caller.
  it('dismissRejected on a pending, an acked or a missing op deletes nothing; on a refused rpc call it removes it', async () => {
    const db = await newDb();
    await putMany(db, [{ table: 'parcels', row: parcel('d1'), op: 'insert' }]);
    await putMany(db, [{ table: 'parcels', row: parcel('d2'), op: 'insert' }]);
    const [pending, acked] = (await db.outbox.toArray()).sort((a, b) => a.row_id.localeCompare(b.row_id));
    await db.outbox.update(acked!.op_id, { status: 'acked' });
    await putRpc(db, F, 'complete_spray_job', 'job1', { p_job: 'job1' });
    const rpc = (await db.outbox.toArray()).find((o) => o.table.startsWith('rpc:'))!;
    await db.outbox.update(rpc.op_id, { status: 'rejected', code: '23514', reason: 'the field is locked' });
    await dismissRejected(db, pending!.op_id);
    await dismissRejected(db, acked!.op_id);
    await dismissRejected(db, 'no-such-op');                                                  // missing: nothing to delete, no error
    expect((await db.outbox.toArray()).map((o) => `${o.row_id}:${o.status}`).sort()).toEqual(['d1:pending', 'd2:acked', 'job1:rejected']);
    await dismissRejected(db, rpc.op_id);                                                     // the control: a refused rpc call has no record on the phone and is removed
    expect((await db.outbox.toArray()).map((o) => `${o.row_id}:${o.status}`).sort()).toEqual(['d1:pending', 'd2:acked']);
  });

  it('an op the server did not answer is a refusal (never «sent»), and a network error leaves everything pending', async () => {
    const db = await newDb();
    await putMany(db, [{ table: 'parcels', row: parcel('q1'), op: 'insert' }]);
    await expect(push(db, server({ applyOps: async () => { throw new Error('offline'); } }), F)).rejects.toThrow('offline');
    expect((await db.outbox.toArray()).map((o) => o.status)).toEqual(['pending']);
    expect(await push(db, server({ applyOps: async () => [] }), F)).toEqual({ sent: 0, rejected: 1 });
    expect((await db.outbox.toArray())[0]).toMatchObject({ status: 'rejected', code: 'no_answer' });
  });
});

describe('transient server errors are retried, never marked refused (hata-96)', () => {
  const twoParcels = async () => {
    const db = await newDb();
    await putMany(db, [{ table: 'parcels', row: parcel('t1'), op: 'insert' }]); await putMany(db, [{ table: 'parcels', row: parcel('t2'), op: 'insert' }]);
    const ids = new Map((await db.outbox.toArray()).map((o) => [o.row_id, o.op_id]));
    return { db, ids };
  };
  it.each([['40P01', 'deadlock detected'], ['55P03', 'could not obtain lock'], ['57014', 'canceling statement due to statement timeout']])('%s keeps the op pending and it is sent again on the next round; the other ops of the call are acked', async (code, reason) => {
    const { db, ids } = await twoParcels();
    let n = 0; const calls: string[][] = [];
    const tr = server({ applyOps: async (ops) => { n++; calls.push(ops.map((o) => String(o.op_id))); return ops.map((o) => (String(o.op_id) === ids.get('t2') && n === 1 ? { op_id: String(o.op_id), status: 'rejected' as const, code, reason } : { op_id: String(o.op_id), status: 'applied' as const })); } });
    expect(await push(db, tr, F)).toMatchObject({ sent: 1, rejected: 0 });
    const by = new Map((await db.outbox.toArray()).map((o) => [o.row_id, o]));
    expect(by.get('t1')!.status).toBe('acked');
    expect(by.get('t2')!.status).toBe('pending');
    expect(by.get('t2')!.code).toBeUndefined();
    expect(await push(db, tr, F)).toMatchObject({ sent: 1, rejected: 0 });   // the next round sends it again, and this time it goes through
    expect((await db.outbox.get(ids.get('t2')!))!.status).toBe('acked');
    expect(calls[1]).toEqual([ids.get('t2')]);
  });
  it('40001 «conflict: …» (ev-38) is still a refusal, and so is a real refusal such as 42501', async () => {
    const { db, ids } = await twoParcels();
    const tr = server({ applyOps: async () => [{ op_id: ids.get('t1')!, status: 'rejected', code: '40001', reason: 'conflict: changed on another phone' }, { op_id: ids.get('t2')!, status: 'rejected', code: '42501', reason: 'permission denied' }] });
    expect(await push(db, tr, F)).toEqual({ sent: 0, rejected: 2 });
    expect((await db.outbox.toArray()).map((o) => o.status)).toEqual(['rejected', 'rejected']);
  });
  it('a transient error inside a group keeps the whole group pending (all or none)', async () => {
    const db = await newDb();
    await putMany(db, [{ table: 'parcels', row: parcel('g1'), op: 'insert' }, { table: 'parcels', row: parcel('g2'), op: 'insert' }]);
    const tr = server({ applyOps: async (ops) => ops.map((o) => ({ op_id: String(o.op_id), status: 'rejected' as const, code: '40P01', reason: String(o.row_id) === 'g1' ? 'deadlock detected' : 'group rolled back: deadlock detected' })) });
    expect(await push(db, tr, F)).toMatchObject({ sent: 0, rejected: 0 });
    expect((await db.outbox.toArray()).map((o) => o.status)).toEqual(['pending', 'pending']);
  });
  it('a transient error stops this round (later ops may depend on it); a queued server call behaves the same', async () => {
    const db = await newDb();
    await putRpc(db, F, 'complete_spray_job', 'job1', { p_job: 'job1' });
    await putMany(db, [{ table: 'parcels', row: parcel('after'), op: 'insert' }]);
    const tr = server({ rpc: async () => ({ ok: false, code: '40P01', reason: 'deadlock detected' }) });
    expect(await push(db, tr, F)).toMatchObject({ sent: 0, rejected: 0 });
    expect(tr.sent).toHaveLength(0);
    expect((await db.outbox.toArray()).map((o) => o.status)).toEqual(['pending', 'pending']);
  });
});

describe('queued server calls (the worker\'s «Έγινε»)', () => {
  it('are sent one by one, in order, outside the apply_ops batches; ok = acked, refused = kept with the server\'s words, a failure keeps them pending', async () => {
    const db = await newDb();
    await putRpc(db, F, 'complete_spray_job', 'job1', { p_job: 'job1', p_ended_at: '2026-11-20T08:00:00Z' });
    await putRpc(db, F, 'complete_spray_job', 'job2', { p_job: 'job2', p_ended_at: '2026-11-20T08:05:00Z' });
    const calls: string[] = [];
    const tr = server({ rpc: async (n, a) => { calls.push(`${n}:${String(a.p_job)}`); return a.p_job === 'job2' ? { ok: false, code: '23514', reason: 'the field is locked' } : { ok: true }; } });
    expect(await push(db, tr, F)).toEqual({ sent: 1, rejected: 1 });
    expect(calls).toEqual(['complete_spray_job:job1', 'complete_spray_job:job2']);
    expect(tr.sent).toHaveLength(0); // nothing went through apply_ops
    const by = new Map((await db.outbox.toArray()).map((o) => [o.row_id, o]));
    expect(by.get('job1')!.status).toBe('acked');
    expect(by.get('job2')).toMatchObject({ status: 'rejected', code: '23514', reason: 'the field is locked' });
    await putRpc(db, F, 'complete_spray_job', 'job3', { p_job: 'job3' });
    await expect(push(db, server({ rpc: async () => { throw new Error('offline'); } }), F)).rejects.toThrow('offline');
    expect((await db.outbox.toArray()).find((o) => o.row_id === 'job3')).toMatchObject({ status: 'pending' });
  });

  it('the HTTP transport turns a 4xx answer into a refusal and a 5xx or a network error into a retry', async () => {
    const mk = (status: number, json: unknown) => httpTransport({ url: 'https://x.example', apiKey: 'pub', token: async () => 't' }, (async () => ({ ok: status < 400, status, json: async () => json })) as unknown as typeof fetch);
    expect(await mk(200, {}).rpc('complete_spray_job', {})).toEqual({ ok: true });
    expect(await mk(400, { code: '23514', message: 'locked' }).rpc('complete_spray_job', {})).toEqual({ ok: false, code: '23514', reason: 'locked' });
    await expect(mk(503, {}).rpc('complete_spray_job', {})).rejects.toThrow('HTTP 503');
    await expect(mk(429, {}).rpc('complete_spray_job', {})).rejects.toThrow('HTTP 429');
    await expect(mk(401, { code: 'PGRST301', message: 'JWT expired' }).rpc('complete_spray_job', {})).rejects.toThrow('HTTP 401');   // an expired token is not a refusal of the record: it is kept and retried with a fresh one
  });
});

describe('an expired token on a queued call', () => {
  it('leaves the worker\'s «Έγινε» pending (not rejected) and the next round with a fresh token delivers it, once', async () => {
    const db = await newDb();
    await putRpc(db, F, 'complete_spray_job', 'job9', { p_job: 'job9', p_ended_at: '2026-11-20T08:00:00Z' });
    let status = 401; let hits = 0;
    const http = httpTransport({ url: 'https://x.example', apiKey: 'pub', token: async () => 't' }, (async () => { hits++; return { ok: status < 400, status, json: async () => ({ code: 'PGRST301', message: 'JWT expired' }) }; }) as unknown as typeof fetch);
    const tr = server({ rpc: http.rpc });
    await expect(push(db, tr, F)).rejects.toThrow('HTTP 401');
    expect((await db.outbox.toArray()).find((o) => o.row_id === 'job9')).toMatchObject({ status: 'pending' });
    status = 200;                                                             // the next round has a fresh token
    expect(await push(db, tr, F)).toEqual({ sent: 1, rejected: 0 });
    expect((await db.outbox.toArray()).find((o) => o.row_id === 'job9')).toMatchObject({ status: 'acked' });
    expect(hits).toBe(2);
  });
});

describe('the server comes back to the phone', () => {
  const answer = (rows: PullAnswer['rows'], more = false, reset = false): PullAnswer => ({ rows, more, reset, cursor: { x: '9', s: rows.length, g: 'g1', v: 'owner' } });
  const row = (table: string, r: Row, seq = 1) => ({ table, x: '5', seq, row: r });

  it('pulled rows are stored without the server-only columns; the cursor is kept, and pages are followed', async () => {
    const db = await newDb();
    const calls: unknown[] = [];
    const pages = [answer([row('parcels', parcel('s1', { server_seq: 7, created_by: 'u', hash: 'h' }))], true), answer([row('parcels', parcel('s2'))])];
    const tr = server({ pull: async (_f, cursor) => { calls.push(cursor); return pages[calls.length - 1]!; } });
    expect(await pull(db, tr, F)).toEqual({ written: 2, reset: false });
    expect(await db.parcels.get('s1')).toEqual(parcel('s1'));
    expect(calls[0]).toBeNull(); expect(calls[1]).toEqual({ x: '9', s: 1, g: 'g1', v: 'owner' });
    expect((await db.settings.get(`sync_cursor:${F}`))?.value).toEqual({ x: '9', s: 1, g: 'g1', v: 'owner' });
  });

  it('a reset (new generation) is reported and the same rows again change nothing', async () => {
    const db = await newDb();
    const tr = server({ pull: async () => answer([row('parcels', parcel('r1'))], false, true) });
    expect((await pull(db, tr, F)).reset).toBe(true);
    await pull(db, tr, F);
    expect(await db.parcels.where('farm_id').equals(F).count()).toBe(1);
  });

  it('this phone\'s own unsent change is not overwritten; append-only records are only added; another farm\'s rows are ignored', async () => {
    const db = await newDb();
    await putMany(db, [{ table: 'parcels', row: parcel('mine', { name: 'local edit' }), op: 'update' }]);
    await putMany(db, [{ table: 'observations', row: { id: 'o1', farm_id: F, parcel_id: 'p', kind: 'pest', note: 'phone', created_at: '2026-11-20T10:00:00Z' }, op: 'insert' }]);
    const tr = server({ pull: async () => answer([
      row('parcels', parcel('mine', { name: 'server version' })), row('observations', { id: 'o1', farm_id: F, note: 'server copy' } as Row),
      row('observations', { id: 'o2', farm_id: F, note: 'new from server' } as Row), row('parcels', { id: 'x', farm_id: 'another-farm', name: 'x' }),
    ]) });
    await pull(db, tr, F);
    expect((await db.parcels.get('mine'))?.name).toBe('local edit');
    expect((await db.observations.get('o1'))?.note).toBe('phone');
    expect((await db.observations.get('o2'))?.note).toBe('new from server');
    expect(await db.parcels.get('x')).toBeUndefined();
  });

  it('syncOnce = push then pull', async () => {
    const db = await newDb();
    await putMany(db, [{ table: 'parcels', row: parcel('z1'), op: 'insert' }]);
    const tr = server({ pull: async () => answer([row('parcels', parcel('z2'))]) });
    expect(await syncOnce(db, tr, F)).toMatchObject({ sent: 1, rejected: 0, written: 1, reset: false });
  });
});

describe('the HTTP transport and the wording', () => {
  it('calls the RPC endpoints with the user\'s token and fails loudly on an HTTP error', async () => {
    const seen: Array<{ url: string; init: RequestInit }> = [];
    const f = (async (url: string, init: RequestInit) => { seen.push({ url, init }); return { ok: true, status: 200, json: async () => [] }; }) as unknown as typeof fetch;
    const tr = httpTransport({ url: 'https://x.example', apiKey: 'pub', token: async () => 'jwt' }, f);
    await tr.applyOps([{ op_id: '1' }]);
    expect(seen[0]!.url).toBe('https://x.example/rest/v1/rpc/apply_ops');
    expect(seen[0]!.init.headers).toMatchObject({ apikey: 'pub', authorization: 'Bearer jwt' });
    expect(JSON.parse(String(seen[0]!.init.body))).toEqual({ p_ops: [{ op_id: '1' }] });
    const bad = httpTransport({ url: 'https://x.example', apiKey: 'pub', token: async () => 'jwt' }, (async () => ({ ok: false, status: 401, json: async () => ({}) })) as unknown as typeof fetch);
    await expect(bad.pull(F, null, 5)).rejects.toThrow('pull: HTTP 401');
  });

  it('«saved · will be sent when there is signal» is the wording only while the sync is live', () => {
    expect(queuedKey(true)).toBe('sync.queuedSignal');
    expect(queuedKey(false)).toBe('worker.queued');
  });
});

// ev-51: an acked entry is kept only as a small stub (no row payload); the marks and the rest of the sync do not change.
describe('the outbox after an ack (ev-51)', () => {
  it('an acked entry keeps its identity and order but no row payload; pending and refused ones keep theirs', async () => {
    const db = await newDb();
    await putMany(db, [{ table: 'parcels', row: parcel('a', { phone: '6900000001' }), op: 'insert' }, { table: 'parcels', row: parcel('b'), op: 'insert' }]);
    await putMany(db, [{ table: 'parcels', row: parcel('c'), op: 'insert' }, { table: 'parcels', row: parcel('d'), op: 'insert' }]);
    const before = new Map((await db.outbox.toArray()).map((o) => [o.row_id, o]));
    const answer = (ops: readonly Record<string, unknown>[]): Answer[] => ops.map((o) => ({ op_id: String(o.op_id), status: o.row_id === 'c' ? 'rejected' : 'applied', ...(o.row_id === 'c' ? { code: 'x', reason: 'no' } : {}) } as Answer));
    await push(db, server({ applyOps: async (ops) => answer(ops) }), F);
    const after = new Map((await db.outbox.toArray()).map((o) => [o.row_id, o]));
    const a = after.get('a')!;
    expect(a.status).toBe('acked');
    expect(a.row == null).toBe(true);                                         // no payload left
    expect(JSON.stringify(a)).not.toContain('6900000001');
    const b0 = before.get('b')!; const b = after.get('b')!;
    expect({ op_id: b.op_id, table: b.table, row_id: b.row_id, op: b.op, seq: b.seq, group_id: b.group_id, group_size: b.group_size, at: b.at })
      .toEqual({ op_id: b0.op_id, table: b0.table, row_id: b0.row_id, op: b0.op, seq: b0.seq, group_id: b0.group_id, group_size: b0.group_size, at: b0.at });
    expect(after.get('c')!.row).toMatchObject({ id: 'c' });                   // the refused one still has what the screen shows and a resend needs
    expect(after.get('d')!.row == null).toBe(true);
  });

  it('the marks survive: sent, refused and still-waiting records say so; a duplicate answer compacts too', async () => {
    const db = await newDb();
    await putMany(db, [{ table: 'parcels', row: parcel('s'), op: 'insert' }]);
    await putMany(db, [{ table: 'parcels', row: parcel('r'), op: 'insert' }]);
    await push(db, server({ applyOps: async (ops) => ops.map((o) => (o.row_id === 'r' ? { op_id: String(o.op_id), status: 'rejected' as const, code: 'x', reason: 'no' } : { op_id: String(o.op_id), status: 'duplicate' as const })) }), F);
    await putMany(db, [{ table: 'parcels', row: parcel('w'), op: 'insert' }]);
    const { syncMarks, refreshPending } = await import('../../src/repo');
    await refreshPending(db);
    expect(syncMarks.value.get('s')).toBe('sent');
    expect(syncMarks.value.get('r')).toBe('rejected');
    expect(syncMarks.value.get('w')).toBe('phone');
    expect((await db.outbox.filter((o) => o.row_id === 's').first())!.row == null).toBe(true);
  });

  it('payloads of ops acked BEFORE this change are left untouched by it (no bulk clean-up of existing data: that needs the owner\'s word)', async () => {
    const name = `old-${crypto.randomUUID()}`;
    const first = new AppDB(name); await first.open();
    await first.outbox.add({ op_id: 'o1', farm_id: F, table: 'customers', row_id: 'k1', op: 'insert', row: { phone: '6911112222' }, device_id: 'd', actor_id: 'a', at: '2026-11-20T10:00:00Z', status: 'acked' });
    first.close();
    const db = new AppDB(name); await db.open();
    expect((await db.outbox.get('o1'))!.row).toMatchObject({ phone: '6911112222' });
  });
});

// hata-98: an op (or group) that keeps getting a transient answer stays pending and keeps being retried, but after STUCK_AFTER rounds in a row the phone says it is «stuck».
describe('a transient hold that does not end (hata-98)', () => {
  const busy = (ops: readonly Record<string, unknown>[]): Answer[] => ops.map((o) => ({ op_id: String(o.op_id), status: 'rejected', code: '40P01', reason: 'deadlock detected' }));
  const one = async (id: string) => { const db = await newDb(); await putMany(db, [{ table: 'parcels', row: parcel(id), op: 'insert' }]); return db; };
  it('the threshold is 5 rounds in a row', () => { expect(STUCK_AFTER).toBe(5); });
  it('is «stuck» only from the STUCK_AFTER-th consecutive transient answer; before that it is only «held»; the op is never deleted and never refused', async () => {
    const db = await one('s1');
    const tr = server({ applyOps: async (ops) => busy(ops) });
    for (let i = 1; i < STUCK_AFTER; i++) { const r = await push(db, tr, F); expect(r).toMatchObject({ sent: 0, rejected: 0, retry: 1 }); expect(r.stuck).toBeFalsy(); }
    const r = await push(db, tr, F);
    expect(r).toMatchObject({ sent: 0, rejected: 0, retry: 1, stuck: true });
    const row = (await db.outbox.toArray())[0]!;
    expect(row.status).toBe('pending'); expect(row.code).toBeUndefined();
    expect((await push(db, tr, F)).stuck).toBe(true);   // and it keeps being retried: the next round asks the server again
    expect(tr.sent).toHaveLength(0);
  });
  it('a stuck op that finally goes through is sent, acked, and the signal is gone', async () => {
    const db = await one('s2'); let down = true;
    const tr = server({ applyOps: async (ops) => (down ? busy(ops) : accept(ops)) });
    for (let i = 0; i < STUCK_AFTER; i++) await push(db, tr, F);
    down = false;
    const r = await push(db, tr, F);
    expect(r).toEqual({ sent: 1, rejected: 0 });
    expect((await db.outbox.toArray())[0]!.status).toBe('acked');
  });
  it('a success in between resets the count: 4 holds, one clean round, 4 holds is not stuck', async () => {
    const db = await one('s3'); let mode: 'busy' | 'ok' = 'busy';
    const tr = server({ applyOps: async (ops) => (mode === 'busy' ? busy(ops) : accept(ops)) });
    for (let i = 0; i < STUCK_AFTER - 1; i++) expect((await push(db, tr, F)).stuck).toBeFalsy();
    mode = 'ok'; await push(db, tr, F);                                  // the op leaves the queue
    await putMany(db, [{ table: 'parcels', row: parcel('s3b'), op: 'insert' }]); mode = 'busy';
    for (let i = 0; i < STUCK_AFTER - 1; i++) expect((await push(db, tr, F)).stuck).toBeFalsy();
  });
  it('a round with nothing pending clears the count too', async () => {
    const db = await one('s4'); const tr = server({ applyOps: async (ops) => busy(ops) });
    for (let i = 0; i < STUCK_AFTER - 1; i++) await push(db, tr, F);
    await db.outbox.clear();
    expect(await push(db, tr, F)).toEqual({ sent: 0, rejected: 0 });
    await putMany(db, [{ table: 'parcels', row: parcel('s4b'), op: 'insert' }]);
    expect((await push(db, tr, F)).stuck).toBeFalsy();
  });
  it('a group is counted as one unit, by its group id', async () => {
    const db = await newDb();
    await putMany(db, [{ table: 'parcels', row: parcel('gg1'), op: 'insert' }, { table: 'parcels', row: parcel('gg2'), op: 'insert' }]);
    const tr = server({ applyOps: async (ops) => busy(ops) });
    for (let i = 1; i < STUCK_AFTER; i++) expect((await push(db, tr, F)).stuck).toBeFalsy();
    expect(await push(db, tr, F)).toMatchObject({ retry: 1, stuck: true });
    expect((await db.outbox.toArray()).map((o) => o.status)).toEqual(['pending', 'pending']);
  });
  it('a queued server call that keeps being held counts the same way', async () => {
    const db = await newDb();
    await putRpc(db, F, 'complete_spray_job', 'jobS', { p_job: 'jobS' });
    const tr = server({ rpc: async () => ({ ok: false, code: '55P03', reason: 'could not obtain lock' }) });
    for (let i = 1; i < STUCK_AFTER; i++) expect((await push(db, tr, F)).stuck).toBeFalsy();
    expect(await push(db, tr, F)).toMatchObject({ retry: 1, stuck: true });
    expect((await db.outbox.toArray())[0]!.status).toBe('pending');
  });
  it('40001 never counts: it is a refusal on the first answer, not a hold', async () => {
    const db = await one('s5');
    const tr = server({ applyOps: async (ops) => ops.map((o) => ({ op_id: String(o.op_id), status: 'rejected' as const, code: '40001', reason: 'conflict: changed on another phone' })) });
    const r = await push(db, tr, F);
    expect(r).toEqual({ sent: 0, rejected: 1 });
    expect((await db.outbox.toArray())[0]!.status).toBe('rejected');
  });
  it('syncOnce hands the hold and the stuck flag on to the runner', async () => {
    const db = await one('s6'); const tr = server({ applyOps: async (ops) => busy(ops) });
    for (let i = 1; i < STUCK_AFTER; i++) expect(await syncOnce(db, tr, F)).toMatchObject({ retry: 1, stuck: false });
    expect(await syncOnce(db, tr, F)).toMatchObject({ retry: 1, stuck: true });
  });
});
