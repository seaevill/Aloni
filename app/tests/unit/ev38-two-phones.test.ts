import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import type { Row } from '../../src/db/schema';
import { putMany } from '../../src/repo';
import { push, type Transport } from '../../src/sync/engine';
import { syncChip } from '../../src/sync/chip';
import { recordMarks } from '../../src/sync/marks';
import { explainRejection } from '../../src/sync/rejection';
import { TEST_FARM_ID as F, newDb } from '../helpers/factories';

// ev-38 (second audit, P0 offline data), the PHONE half of D-05 and D-06. The two-phone LOSS itself happens on the server (apply_ops writes the whole row) and is reproduced in
// supabase/tests/ev38_two_devices.sql; these two tests only pin what the phone must keep doing while that is fixed: a refusal is never shown as «sent», and an op never leaves for another farm.
const F2 = '22222222-2222-4222-8222-222222222222';
const harvest = (id: string, farm = F): Row => ({ id, farm_id: farm, planting_id: 'pl1', cut_by: 'w1', crates_str: '3', harvested_at: '2026-12-02T08:00:00Z' });
const refuse = (code: string, reason: string): Transport['applyOps'] => async (ops) => ops.map((o) => ({ op_id: String(o.op_id), status: 'rejected' as const, code, reason }));
const tr = (applyOps: Transport['applyOps']): Transport & { sent: Array<readonly Record<string, unknown>[]> } => {
  const sent: Array<readonly Record<string, unknown>[]> = [];
  return { sent, applyOps: async (ops) => { sent.push(ops); return applyOps(ops); }, pull: async () => ({ rows: [], more: false, reset: false, cursor: null }), rpc: async () => ({ ok: true }) };
};

describe('ev-38 D-06: a worker whose access ended', () => {
  it('her queued harvest is refused by the server: the phone keeps it, marks it refused (never sent), and the chip does not say everything works', async () => {
    const db = await newDb();
    await putMany(db, [{ table: 'job_harvest', row: harvest('h1'), op: 'insert' }]);
    const reason = 'new row violates row-level security policy for table "job_harvest"';
    expect(await push(db, tr(refuse('42501', reason)), F)).toEqual({ sent: 0, rejected: 1 });
    const ops = await db.outbox.toArray();
    expect(ops[0]).toMatchObject({ status: 'rejected', code: '42501', reason });
    expect(recordMarks(ops).get('h1')).toBe('rejected');                       // not 'sent'
    expect(await db.job_harvest.get('h1')).toBeTruthy();                       // the record stays on the phone
    const now = Date.parse('2026-12-02T09:00:00Z');
    const chip = syncChip({ connected: true, enabled: true, online: true, pending: 0, rejected: 1, failed: false, stuck: false, signedOut: false, lastOk: new Date(now).toISOString(), now }, () => '09:00');
    expect(chip?.keys).toContainEqual({ key: 'sync.refused', n: 1 });
    expect(chip?.keys.some((k) => k.key === 'sync.ok')).toBe(false);
    expect(chip?.tone).toBe('warn');
    expect(explainRejection('job_harvest', reason, '42501')).toMatchObject({ why: 'rejected.why.permission' });   // the owner is told in plain words
    expect(await push(db, tr(refuse('42501', reason)), F)).toEqual({ sent: 0, rejected: 0 });                      // and it is not retried by itself
  });
});

describe('ev-38 D-05: the right farm', () => {
  it('a push for one farm never sends the ops queued for another farm (a switched account cannot post them under the wrong farm)', async () => {
    const db = await newDb();
    await putMany(db, [{ table: 'job_harvest', row: harvest('h-a'), op: 'insert' }]);
    await putMany(db, [{ table: 'job_harvest', row: harvest('h-b', F2), op: 'insert' }]);
    const t = tr(async (ops) => ops.map((o) => ({ op_id: String(o.op_id), status: 'applied' as const })));
    expect(await push(db, t, F)).toEqual({ sent: 1, rejected: 0 });
    expect(t.sent.flat().map((o) => o.row_id)).toEqual(['h-a']);
    expect((await db.outbox.where('farm_id').equals(F2).toArray()).map((o) => o.status)).toEqual(['pending']);
  });
});
