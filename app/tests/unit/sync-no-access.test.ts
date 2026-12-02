import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import { putMany } from '../../src/repo';
import { NoAccessError, noAccessFarm, loadNoAccess } from '../../src/sync/access';
import { pull, push, type Transport } from '../../src/sync/engine';
import { httpTransport } from '../../src/sync/http';
import { createRunner } from '../../src/sync/run';
import { TEST_FARM_ID as F, newDb } from '../helpers/factories';

// hata-93 (S-07): a closed membership (farm_members.active = false, migration 0043) is never announced by the server: apply_ops answers a RLS refusal (42501) or «nothing to update» (P0002), pull answers an empty reset.
// The phone asks the account's own farm_members row, and only then stops: records stay pending, nothing is marked refused.
const rlsRefusal = (ops: readonly Record<string, unknown>[]) => ops.map((o) => ({ op_id: String(o.op_id), status: 'rejected' as const, code: '42501', reason: 'new row violates row-level security policy for table "observations"' }));
const cursor = { x: '1', s: 1, g: 'g1', v: 'abc' };
const closed = (over: Partial<Transport> = {}): Transport & { calls: string[] } => {
  const calls: string[] = [];
  return { calls, applyOps: async (ops) => { calls.push('applyOps'); return rlsRefusal(ops); }, pull: async () => { calls.push('pull'); return { rows: [], more: false, reset: false, cursor }; }, rpc: async () => ({ ok: true }), membership: async () => { calls.push('membership'); return 'inactive'; }, ...over };
};
const write = (db: Awaited<ReturnType<typeof newDb>>) => putMany(db, [{ table: 'parcels', row: { id: 'p1', farm_id: F, name: 'P', area_str: '1' }, op: 'insert' }]);

beforeEach(() => { noAccessFarm.value = undefined; });

describe('the server closed this account\'s membership', () => {
  it('a refusal (42501) is checked BEFORE it is marked: the record stays pending, the error says no access', async () => {
    const db = await newDb(); await write(db); const tr = closed();
    await expect(push(db, tr, F)).rejects.toBeInstanceOf(NoAccessError);
    expect((await db.outbox.toArray()).map((o) => o.status)).toEqual(['pending']);   // not refused, not deleted
    expect(await db.parcels.get('p1')).toBeTruthy();
  });

  it('a pull that RESETS and brings nothing is checked before the phone trims or moves its cursor', async () => {
    const db = await newDb(); const tr = closed({ pull: async () => ({ rows: [], more: false, reset: true, cursor }) });
    await expect(pull(db, tr, F)).rejects.toBeInstanceOf(NoAccessError);
    expect(await db.settings.get(`sync_cursor:${F}`)).toBeUndefined();
  });

  it('the runner stops: the no-access state is set and kept, pending stays pending, and later rounds send and fetch nothing', async () => {
    const db = await newDb(); await write(db); const tr = closed();
    const run = createRunner({ db, transport: async () => tr, farm: () => F, online: () => true, changed: () => undefined });
    expect(await run.tick()).toBe('skipped');
    expect(noAccessFarm.value).toBe(F);
    noAccessFarm.value = undefined; await loadNoAccess(db);   // survives a reload
    expect(noAccessFarm.value).toBe(F);
    tr.calls.length = 0;
    expect(await run.tick()).toBe('skipped');
    expect(tr.calls).toEqual(['membership']);   // only the one question: no applyOps, no pull
    expect((await db.outbox.toArray()).map((o) => o.status)).toEqual(['pending']);
  });

  it('a re-hire: when the server says active again, sync resumes by itself and the pending record goes up', async () => {
    const db = await newDb(); await write(db); let open = false;
    const tr = closed({ membership: async () => (open ? 'active' : 'inactive'), applyOps: async (ops) => (open ? ops.map((o) => ({ op_id: String(o.op_id), status: 'applied' as const })) : rlsRefusal(ops)) });
    const run = createRunner({ db, transport: async () => tr, farm: () => F, online: () => true, changed: () => undefined });
    await run.tick(); expect(noAccessFarm.value).toBe(F);
    open = true;
    expect(await run.tick()).toBe('ok');
    expect(noAccessFarm.value).toBeUndefined();
    expect((await db.outbox.toArray()).map((o) => o.status)).toEqual(['acked']);
  });

  it('an ordinary refusal of an ACTIVE member is still a refusal (marked, shown), and an unrelated code never asks', async () => {
    const db = await newDb(); await write(db);
    const active = closed({ membership: async () => 'active' });
    expect(await push(db, active, F)).toEqual({ sent: 0, rejected: 1 });
    expect((await db.outbox.toArray()).map((o) => o.status)).toEqual(['rejected']);
    const db2 = await newDb(); await write(db2);
    const other = closed({ applyOps: async (ops) => ops.map((o) => ({ op_id: String(o.op_id), status: 'rejected' as const, code: '23514', reason: 'check' })) });
    expect(await push(db2, other, F)).toEqual({ sent: 0, rejected: 1 });
    expect(other.calls).toEqual([]);
  });

  it('a failure of the question itself stops nothing: the round fails, the record stays pending, the screen does not appear', async () => {
    const db = await newDb(); await write(db);
    const run = createRunner({ db, transport: async () => closed({ membership: async () => { throw new Error('offline'); } }), farm: () => F, online: () => true, changed: () => undefined });
    expect(await run.tick()).toBe('failed');
    expect(noAccessFarm.value).toBeUndefined();
    expect((await db.outbox.toArray()).map((o) => o.status)).toEqual(['pending']);
  });

  it('the Demo farm never syncs, so it is never affected (the runner is given no farm)', async () => {
    const db = await newDb(); const tr = closed();
    const run = createRunner({ db, transport: async () => tr, farm: () => '', online: () => true, changed: () => undefined });
    expect(await run.tick()).toBe('skipped'); expect(tr.calls).toEqual([]); expect(noAccessFarm.value).toBeUndefined();
  });
});

describe('the real question: the account\'s own farm_members row', () => {
  const ep = (body: unknown, status = 200) => { const seen: string[] = []; const f = (async (u: string) => { seen.push(u); return new Response(JSON.stringify(body), { status }); }) as unknown as typeof fetch; return { seen, t: httpTransport({ url: 'https://x.test', apiKey: 'k', token: async () => 't', user: () => 'u1' }, f) }; };
  it('active: false, or no row at all, is «inactive»; an active row is «active»; a server error throws', async () => {
    expect(await ep([{ active: false }]).t.membership!(F)).toBe('inactive');
    expect(await ep([]).t.membership!(F)).toBe('inactive');
    const a = ep([{ active: true }]); expect(await a.t.membership!(F)).toBe('active');
    expect(a.seen[0]).toContain(`farm_id=eq.${F}`); expect(a.seen[0]).toContain('user_id=eq.u1');
    await expect(ep({}, 500).t.membership!(F)).rejects.toThrow('HTTP 500');
  });
});
