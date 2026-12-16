import 'fake-indexeddb/auto';
import { readFileSync } from 'node:fs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { OutboxRow, Row } from '../../src/db/schema';
import { actorId, deviceId, putMany, putRpc } from '../../src/repo';
import { SPRAY_COPY_COLUMNS, buildCorrection, buildWaitEntry } from '../../src/spray/spray';
import { batches, push, type Transport } from '../../src/sync/engine';
import { TEST_FARM_ID as F, newDb } from '../helpers/factories';

// F2 + F9 (owner / worker ownership of an amending row) and F11 (send order must not depend on the phone's clock).

const contract = JSON.parse(readFileSync(new URL('../../../supabase/tests/phone-columns.json', import.meta.url), 'utf8')) as Record<string, string[]>;
/** A spray as a PULL gives it: the worker wrote it, and the server added its own columns. */
const pulled: Row = {
  id: 'sp0', farm_id: F, job_id: 'j1', product_id: 'prod', applicator_id: 'w1', sprayed_at: '2026-11-20T08:00:00Z', dose_str: '0.025', dose_unit: 'ml/str', label_state: 'signed', label_use_id: 'lu',
  phi_days: '7', rei_hours: '24', phi_source: 'label', phi_until: '2026-11-27T08:00:00Z', rei_until: '2026-11-21T08:00:00Z', flags: [], created_at: '2026-11-20T09:00:00Z',
  actor_id: 'worker-actor', device_id: 'worker-device', chain_no: 4, hash: 'h', prev_hash: 'p', received_at: '2026-11-20T09:00:01Z', created_by: 'u', server_seq: 9, local_only_note: 'x',
};
const unknownWait: Row = { ...pulled, id: 'sp1', phi_days: undefined, rei_hours: undefined, phi_until: undefined, rei_until: undefined, label_state: 'unsigned' };
const input = { dose: '0,03', doseUnit: 'ml/str' as const, sprayedAt: '2026-11-20T08:30:00Z', applicatorId: 'w1', qty: '', water: '', note: '', reason: 'typo' };
const ids = { spray: 's2', moveIn: 'mi', moveOut: 'mo' };

describe('an amending spray row copies only the columns the phone writes (F2, F9)', () => {
  it('the copy list is the job_spray contract of the phone, without the two stamped ids', () => {
    // lp-30: the contract now lists the fields only an optional box sets. bbch and prescription_no are carried over by name in amendSpray / buildWaitEntry; mix_id and late_reason are NOT carried
    // over by a correction today (found by lp-30; kept here as a named list so that carrying them over, or dropping them from the contract, turns this red until the list is updated).
    const NOT_IN_COPY_LIST = ['bbch', 'prescription_no', 'late_reason', 'mix_id'];
    expect([...SPRAY_COPY_COLUMNS].sort()).toEqual(contract.job_spray.filter((c) => c !== 'actor_id' && c !== 'device_id' && !NOT_IN_COPY_LIST.includes(c)).sort());
    for (const c of NOT_IN_COPY_LIST) { expect(contract.job_spray).toContain(c); expect(SPRAY_COPY_COLUMNS as readonly string[]).not.toContain(c); }
  });
  it('a correction of a pulled spray has no server column, no foreign key of the original and no author of the original', () => {
    const r = buildCorrection(pulled, input, { movements: [], lotBalance: undefined }, F, '2026-11-21T08:00:00Z', ids);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    for (const k of Object.keys(r.spray)) expect(contract.job_spray, k).toContain(k);
    for (const k of ['chain_no', 'hash', 'prev_hash', 'received_at', 'created_by', 'server_seq', 'local_only_note', 'actor_id', 'device_id']) expect(r.spray, k).not.toHaveProperty(k);
  });
  it('a waiting period entered for a spray of unknown wait carries the same: nothing of the original author or the server', () => {
    const r = buildWaitEntry(unknownWait, '7', '24', '2026-11-21T08:00:00Z', 'sp2', 'label');
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    for (const k of Object.keys(r.row)) expect(contract.job_spray, k).toContain(k);
    for (const k of ['chain_no', 'hash', 'received_at', 'created_by', 'server_seq', 'local_only_note', 'actor_id', 'device_id']) expect(r.row, k).not.toHaveProperty(k);
  });
  it('the Reg. (EU) 2023/564 fields of the original (bbch, prescription_no) stay on the waiting entry and on the correction', () => {
    const w = buildWaitEntry({ ...unknownWait, bbch: '14', prescription_no: '123' }, '7', '24', '2026-11-21T08:00:00Z', 'sp3', 'label');
    expect(w.ok && w.row).toMatchObject({ bbch: '14', prescription_no: '123' });
    const c = buildCorrection({ ...pulled, bbch: '14', prescription_no: '123' }, input, { movements: [], lotBalance: undefined }, F, '2026-11-21T08:00:00Z', ids);
    expect(c.ok && c.spray).toMatchObject({ bbch: '14', prescription_no: '123' });
  });
  it('the tank mix link (mix_id) of the original stays on the waiting entry and on the correction; an original without one gets none (hata-167)', () => {
    const w = buildWaitEntry({ ...unknownWait, mix_id: 'mix-1' }, '7', '24', '2026-11-21T08:00:00Z', 'sp4', 'label');
    expect(w.ok && w.row).toMatchObject({ mix_id: 'mix-1' });
    const c = buildCorrection({ ...pulled, mix_id: 'mix-1' }, input, { movements: [], lotBalance: undefined }, F, '2026-11-21T08:00:00Z', ids);
    expect(c.ok && c.spray).toMatchObject({ mix_id: 'mix-1' });
    const w0 = buildWaitEntry(unknownWait, '7', '24', '2026-11-21T08:00:00Z', 'sp5', 'label');
    const c0 = buildCorrection(pulled, input, { movements: [], lotBalance: undefined }, F, '2026-11-21T08:00:00Z', ids);
    expect(w0.ok && w0.row).not.toHaveProperty('mix_id');
    expect(c0.ok && c0.spray).not.toHaveProperty('mix_id');
  });
  it('saved on the owner phone, the amending row names the owner and the owner phone, not the worker', async () => {
    const db = await newDb();
    const r = buildWaitEntry(unknownWait, '7', '24', '2026-11-21T08:00:00Z', 'sp2', 'label');
    if (!r.ok) throw new Error('setup');
    await putMany(db, [{ table: 'job_spray', row: r.row, op: 'insert' }]);
    const saved = (await db.job_spray.get('sp2'))!;
    expect(saved.actor_id).toBe(await actorId(db)); expect(saved.device_id).toBe(await deviceId(db));
    expect(saved.actor_id).not.toBe('worker-actor');
    const op = (await db.outbox.toArray())[0]!;
    expect((op.row as Row).actor_id).toBe(op.actor_id); expect((op.row as Row).device_id).toBe(op.device_id);
  });
});

const parcel = (id: string): Row => ({ id, farm_id: F, name: id, area_str: '0.5' });
const planting = (id: string, parcelId: string): Row => ({ id, farm_id: F, parcel_id: parcelId, crop_id: 'c', area_str: '0.5' });

describe('send order follows a counter on the phone, not its clock (F11)', () => {
  afterEach(() => { vi.useRealTimers(); });
  it('a clock a week fast and then corrected: the planting still goes after its parcel', async () => {
    const db = await newDb();
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-12-07T10:00:00Z'));
    await putMany(db, [{ table: 'parcels', row: parcel('pa'), op: 'insert' }]);
    vi.setSystemTime(new Date('2026-11-30T10:00:00Z'));
    await putMany(db, [{ table: 'plantings', row: planting('pl', 'pa'), op: 'insert' }]);
    const order = batches(await db.outbox.toArray()).flat().map((o) => o.table);
    expect(order).toEqual(['parcels', 'plantings']);
  });
  it('after a restart the clock may be a week behind what it was: the counter still puts the parcel first', () => {
    const e = (id: string, table: string, at: string, seq: number): OutboxRow => ({ op_id: id, farm_id: F, table, row_id: id, op: 'insert', row: {}, device_id: 'd', actor_id: 'a', at, status: 'pending', seq });
    const sent = batches([e('pl', 'plantings', '2026-11-30T10:00:00Z', 2), e('pa', 'parcels', '2026-12-07T10:00:00Z', 1)]).flat().map((o) => o.op_id);
    expect(sent).toEqual(['pa', 'pl']);
  });
  it('the counter is stored on the phone: it goes on after a restart of the app and is never reused', async () => {
    const db = await newDb();
    await putMany(db, [{ table: 'parcels', row: parcel('a'), op: 'insert' }]);
    await putMany(db, [{ table: 'parcels', row: parcel('b'), op: 'insert' }]);
    const seqs = (await db.outbox.toArray()).map((o) => o.seq);
    expect(seqs.every((s) => typeof s === 'number')).toBe(true);
    expect(new Set(seqs).size).toBe(2);
    expect((await db.settings.get('op_seq'))?.value).toBe(Math.max(...(seqs as number[])));
    await putMany(db, [{ table: 'parcels', row: parcel('c'), op: 'insert' }]);
    expect((await db.outbox.toArray()).find((o) => o.row_id === 'c')?.seq).toBe(Math.max(...(seqs as number[])) + 1);
  });
  it('ops of one transaction keep their order (a parcel before its planting) and the counter is a device-only setting', async () => {
    const db = await newDb();
    await putMany(db, [{ table: 'plantings', row: planting('pl', 'pa'), op: 'insert' }, { table: 'parcels', row: parcel('pa'), op: 'insert' }]);
    const o = await db.outbox.toArray();
    expect(new Set(o.map((x) => x.seq)).size).toBe(1);   // one phone transaction, one counter value
    expect(batches(o).flat().map((x) => x.table)).toEqual(['parcels', 'plantings']);   // so the parent still goes first
    const { isDeviceOnlyKey } = await import('../../src/repo/backup');
    expect(isDeviceOnlyKey('op_seq')).toBe(true);
  });
  it('queued server calls go in the same order as the records: a call made between two writes is sent between them', async () => {
    const db = await newDb();
    await putMany(db, [{ table: 'parcels', row: parcel('a'), op: 'insert' }]);
    await putRpc(db, F, 'complete_spray_job', 'job1', { p_job: 'job1' });
    await putMany(db, [{ table: 'parcels', row: parcel('b'), op: 'insert' }]);
    const log: string[] = [];
    const tr: Transport = {
      applyOps: async (ops) => { log.push(`ops:${ops.map((o) => String(o.row_id)).join(',')}`); return ops.map((o) => ({ op_id: String(o.op_id), status: 'applied' as const })); },
      pull: async () => ({ rows: [], more: false, reset: false, cursor: null }),
      rpc: async (name) => { log.push(`rpc:${name}`); return { ok: true }; },
    };
    await push(db, tr, F);
    expect(log).toEqual(['ops:a', 'rpc:complete_spray_job', 'ops:b']);
  });
  it('old queue entries without a counter still sort by their time, before the counted ones', () => {
    const e = (id: string, at: string, seq?: number): OutboxRow => ({ op_id: id, farm_id: F, table: 'parcels', row_id: id, op: 'insert', row: {}, device_id: 'd', actor_id: 'a', at, status: 'pending', ...(seq === undefined ? {} : { seq }) });
    expect(batches([e('new', '2026-01-01T00:00:00Z', 1), e('old2', '2026-11-02T00:00:00Z'), e('old1', '2026-11-01T00:00:00Z')]).flat().map((o) => o.op_id)).toEqual(['old1', 'old2', 'new']);
  });
});
