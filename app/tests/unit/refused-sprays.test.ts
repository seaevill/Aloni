import 'fake-indexeddb/auto';
import { afterEach, describe, expect, it } from 'vitest';
import type { Row } from '../../src/db/schema';
import { put, refreshPending } from '../../src/repo';
import { dismissRejected } from '../../src/repo/sync-apply';
import { refusedIds, refusedRecordIds } from '../../src/sync/refused';
import { acceptedSprays, effectiveSprays, sprayForks } from '../../src/spray/spray';
import { registerLines, type Fmt } from '../../src/export/register';
import { TEST_FARM_ID as F, newDb } from '../helpers/factories';

// F7 (evaluation 2026-11-28): a spray row the server refused must not stay «in force»; two offline corrections of one record must not both stay as heads.
const spray = (id: string, over: Partial<Row> = {}): Row => ({ id, farm_id: F, job_id: 'j1', product_id: 'p', sprayed_at: '2026-11-20T08:00:00Z', created_at: '2026-11-20T08:00:00Z', ...over });
const fmt: Fmt = { when: (s) => s, num: (s) => s, name: () => '', flag: (f) => f, label: (s) => s, unit: (u) => u };
afterEach(() => { refusedIds.value = new Set(); });

describe('refused spray rows', () => {
  it('a refused CORRECTION never replaces the record it amends: for the waiting periods BOTH count (the longer wait wins); exports list only the original', () => {
    refusedIds.value = new Set(['a']);
    const rows = [spray('o'), spray('a', { amends_id: 'o', created_at: '2026-11-21T08:00:00Z' })];
    expect(effectiveSprays(rows).map((r) => r.id)).toEqual(['o', 'a']);
    expect(acceptedSprays(rows).map((r) => r.id)).toEqual(['o']);
  });
  it('a refused ORIGINAL keeps counting for the waiting periods (the product WAS sprayed), but is left out of the accepted list used for exports', () => {
    refusedIds.value = new Set(['o']);
    const rows = [spray('o')];
    expect(effectiveSprays(rows).map((r) => r.id)).toEqual(['o']);
    expect(acceptedSprays(rows)).toEqual([]);
  });
  it('escape attempt: a register export has no line for a refused spray, accepted ones stay', () => {
    refusedIds.value = new Set(['bad']);
    const lines = registerLines({ sprays: [spray('ok'), spray('bad')], links: [], plantings: [], parcels: [], crops: [], products: [], workers: [] }, fmt);
    expect(lines.map((l) => l.record)).toEqual(['ok']);
  });
});

describe('forked corrections', () => {
  const o = spray('o');
  const a = spray('a', { amends_id: 'o', created_at: '2026-11-21T08:00:00Z' });
  const b = spray('b', { amends_id: 'o', created_at: '2026-11-21T09:00:00Z' });
  it('probe D3: two corrections of one record give ONE head (the later one), and the other is flagged as a fork', () => {
    expect(acceptedSprays([o, a, b]).map((r) => r.id)).toEqual(['b']);
    expect(effectiveSprays([o, a, b]).map((r) => r.id)).toEqual(['a', 'b']);   // the waiting periods keep BOTH
    expect(sprayForks([o, a, b]).map((r) => r.id)).toEqual(['a']);
  });
  it('the answer does not depend on the order of the rows; equal times fall back to the id', () => {
    const c = spray('c', { amends_id: 'o', created_at: '2026-11-21T09:00:00Z' });
    expect(acceptedSprays([c, b, o, a]).map((r) => r.id)).toEqual(['c']);
    expect(acceptedSprays([a, o, b, c]).map((r) => r.id)).toEqual(['c']);
  });
  it('a refused correction loses to an accepted one even when it is later, and is not counted as a fork', () => {
    refusedIds.value = new Set(['b']);
    expect(acceptedSprays([o, a, b]).map((r) => r.id)).toEqual(['a']);
    expect(sprayForks([o, a, b])).toEqual([]);
  });
  it('a normal single correction chain is unchanged', () => {
    expect(effectiveSprays([o, a]).map((r) => r.id)).toEqual(['a']);
    expect(sprayForks([o, a])).toEqual([]);
  });
});

describe('which records the outbox says are refused', () => {
  const op = (row_id: string, status: 'pending' | 'acked' | 'rejected' | 'dismissed', table = 'job_spray', at = '2026-11-20T10:00:00Z') => ({ table, row_id, status, at });
  it('rejected and refused-then-seen spray and harvest rows count; pending, acked and other tables do not', () => {
    const ids = refusedRecordIds([op('r', 'rejected'), op('d', 'dismissed'), op('h', 'rejected', 'job_harvest'), op('p', 'pending'), op('k', 'acked'), op('x', 'rejected', 'parcels')]);
    expect([...ids].sort()).toEqual(['d', 'h', 'r']);
  });
  it('a dismissed op that a later accepted op released no longer counts', () => {
    expect(refusedRecordIds([op('d', 'dismissed', 'job_spray', '2026-11-20T10:00:00Z'), op('d', 'acked', 'job_spray', '2026-11-20T11:00:00Z')]).size).toBe(0);
  });
  it('refreshPending fills the live set; «Το είδα» keeps the row refused', async () => {
    const db = await newDb();
    await put(db, 'job_spray', { ...spray('s1') }, 'insert');
    const o = (await db.outbox.toArray())[0]!;
    await db.outbox.update(o.op_id, { status: 'rejected', code: '23514', reason: 'no' });
    await refreshPending(db);
    expect(refusedIds.value.has('s1')).toBe(true);
    await dismissRejected(db, o.op_id);
    expect(refusedIds.value.has('s1')).toBe(true);
  });
});
