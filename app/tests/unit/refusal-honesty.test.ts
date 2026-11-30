import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import type { OutboxRow, Row } from '../../src/db/schema';
import { put, putRpc, refreshPending, syncMarks, unsentOps } from '../../src/repo';
import { applyPulled, discardPhoneOnly, dismissRejected } from '../../src/repo/sync-apply';
import { recordMarks } from '../../src/sync/marks';
import { wipeAllowed } from '../../src/account/wipe';
import { TEST_FARM_ID as F, newDb } from '../helpers/factories';

// F6 (evaluation 2026-11-28): «Το είδα» must not make a record the server refused look «sent» and must not let the next pull silently replace it.
const parcel = (name: string): Row => ({ id: 'p1', farm_id: F, name, area_str: '0.5' });
const serverParcel = (name: string): { table: string; row: Record<string, unknown> } => ({ table: 'parcels', row: { id: 'p1', farm_id: F, name, area_str: '0.5' } });
const op = (row_id: string, status: OutboxRow['status'], at: string) => ({ table: 'parcels', row_id, status, at });

/** Probe D6: the server accepted «A», refused the later edit «B»; the owner pressed «Το είδα». */
async function refusedThenSeen() {
  const db = await newDb();
  await put(db, 'parcels', parcel('A'), 'insert'); await db.outbox.toCollection().modify({ status: 'acked' });
  await put(db, 'parcels', parcel('B'), 'update');
  const second = (await db.outbox.where('status').equals('pending').toArray())[0]!;
  await db.outbox.update(second.op_id, { status: 'rejected', code: '42501', reason: 'no' });
  await dismissRejected(db, second.op_id);
  return { db, second };
}

describe('«Το είδα» keeps the record honest', () => {
  it('the op is kept as «dismissed» (not deleted) and the record is marked «phone only», never «sent»', async () => {
    const { db, second } = await refusedThenSeen();
    expect((await db.outbox.get(second.op_id))?.status).toBe('dismissed');
    await refreshPending(db);
    expect(syncMarks.value.get('p1')).toBe('phoneonly');
  });
  it('a pull does NOT overwrite the phone-only record (probe D6: the name stays «B»)', async () => {
    const { db } = await refusedThenSeen();
    await applyPulled(db, F, [serverParcel('A')]);
    expect((await db.parcels.get('p1'))?.name).toBe('B');
  });
  it('escape attempt: a pull of ANOTHER record does not disturb it, and a re-save that the server accepts frees the record again', async () => {
    const { db } = await refusedThenSeen();
    await applyPulled(db, F, [{ table: 'parcels', row: { id: 'p2', farm_id: F, name: 'other', area_str: '1' } }]);
    expect((await db.parcels.get('p1'))?.name).toBe('B');
    await put(db, 'parcels', parcel('C'), 'update');
    await db.outbox.where('status').equals('pending').modify({ status: 'acked' });
    await refreshPending(db);
    expect(syncMarks.value.get('p1')).toBe('sent');
    await applyPulled(db, F, [serverParcel('C2')]);
    expect((await db.parcels.get('p1'))?.name).toBe('C2');
  });
  it('discarding the phone-only version explicitly lets the server version come back', async () => {
    const { db } = await refusedThenSeen();
    await discardPhoneOnly(db, 'p1');
    await applyPulled(db, F, [serverParcel('A')]);
    expect((await db.parcels.get('p1'))?.name).toBe('A');
  });
  it('a refused queued server call (no record on the phone) is simply removed: nothing to keep, nothing to block', async () => {
    const db = await newDb();
    await putRpc(db, F, 'claim_job', 'j1', {});
    const o = (await db.outbox.toArray())[0]!;
    await db.outbox.update(o.op_id, { status: 'rejected', code: 'taken', reason: 'taken' });
    await dismissRejected(db, o.op_id);
    expect(await db.outbox.get(o.op_id)).toBeUndefined();
  });
});

describe('marks', () => {
  it('a dismissed op shows «phoneonly»; refused and waiting still win; a later accepted op frees it', () => {
    expect(recordMarks([op('a', 'dismissed', '1')]).get('a')).toBe('phoneonly');
    expect(recordMarks([op('a', 'acked', '1'), op('a', 'dismissed', '2')]).get('a')).toBe('phoneonly');
    expect(recordMarks([op('a', 'dismissed', '1'), op('a', 'rejected', '2')]).get('a')).toBe('rejected');
    expect(recordMarks([op('a', 'dismissed', '1'), op('a', 'pending', '2')]).get('a')).toBe('phone');
    expect(recordMarks([op('a', 'dismissed', '1'), op('a', 'acked', '2')]).get('a')).toBe('sent');
  });
});

describe('the wipe guard counts what the server did not accept', () => {
  it('a refused op and a dismissed op both count as unsent', async () => {
    const { db, second } = await refusedThenSeen();
    await refreshPending(db);
    expect(unsentOps.value).toBe(1);                                    // dismissed
    await db.outbox.update(second.op_id, { status: 'rejected' }); await refreshPending(db);
    expect(unsentOps.value).toBe(1);                                    // refused
    await discardPhoneOnly(db, 'p1'); await db.outbox.delete(second.op_id); await refreshPending(db);
    expect(unsentOps.value).toBe(0);
    const base = { typed: 'x', phrase: 'x', lastBackup: new Date().toISOString(), nowMs: Date.now() };
    expect(wipeAllowed({ ...base, unsent: 1 })).toEqual({ ok: false, why: 'unsent' });
  });
});
