import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import type { AppDB, Row } from '../../src/db/schema';
import { guardAppendOnly, putMany } from '../../src/repo';
import { pull, type PullAnswer, type Transport } from '../../src/sync/engine';
import { TEST_FARM_ID as F, newDb } from '../helpers/factories';

// ev-33 (finding F10): after a pull `reset` on a WORKER phone, rows the server no longer shows (a job given to someone else, and what hangs on it) leave the phone,
// unless the phone still has something to say about them. The server's data is never touched: this only tidies this phone's copy.
const job = (id: string): Row => ({ id, farm_id: F, kind: 'sow' });
const jp = (id: string, job_id: string): Row => ({ id, farm_id: F, job_id, planting_id: 'pl' });
const spray = (id: string, job_id: string): Row => ({ id, farm_id: F, job_id });
const product = (id: string): Row => ({ id, farm_id: F, name: id });
const entry = (table: string, r: Row) => ({ table, x: '5', seq: 1, row: r });
const cur = (v: string) => ({ x: '9', s: 1, g: 'g1', v });
const page = (rows: PullAnswer['rows'], v: string, more = false, reset = false): PullAnswer => ({ rows, more, reset, cursor: cur(v) });
const tr = (pages: Array<PullAnswer | Error>): Transport => {
  let i = 0;
  return { applyOps: async () => [], rpc: async () => ({ ok: true }), pull: async () => { const p = pages[i++]; if (p === undefined) throw new Error('no more pages'); if (p instanceof Error) throw p; return p; } };
};
/** What this phone holds after an earlier pull: job j1 and j2 (j1 is about to go to someone else), what hangs on them, and a parcel. */
async function phone(): Promise<AppDB> {
  const db = await newDb(); guardAppendOnly(db);
  for (const j of ['j1', 'j2']) await db.jobs.put(job(j));
  await db.job_plantings.bulkPut([jp('jp1', 'j1'), jp('jp2', 'j2')]);
  await db.job_spray.bulkPut([spray('s1', 'j1'), spray('s2', 'j2')]);
  await db.products.bulkPut([product('pr1'), product('pr2')]);
  await db.parcels.put({ id: 'pa', farm_id: F, name: 'pa', area_str: '0.5' });
  return db;
}
const keep2 = [entry('jobs', job('j2')), entry('job_plantings', jp('jp2', 'j2')), entry('job_spray', spray('s2', 'j2')), entry('products', product('pr2'))];
const ids = async (db: AppDB, t: 'jobs' | 'job_plantings' | 'job_spray' | 'products') => (await db[t].toArray()).map((r) => r.id).sort();

describe('a reset pull on a worker phone', () => {
  it('removes the job the server no longer shows and what hangs on it; the rest stays', async () => {
    const db = await phone();
    await pull(db, tr([page(keep2, 'w2', false, true)]), F);
    expect(await ids(db, 'jobs')).toEqual(['j2']); expect(await ids(db, 'job_plantings')).toEqual(['jp2']);
    expect(await ids(db, 'job_spray')).toEqual(['s2']); expect(await ids(db, 'products')).toEqual(['pr2']);
    expect(await db.parcels.get('pa')).toBeTruthy();   // parcels are not scoped to a worker's jobs
  });

  it('a worker who lost every job (an empty reset) keeps no job, but still keeps unscoped records', async () => {
    const db = await phone();
    await db.job_harvest.put({ id: 'h1', farm_id: F, planting_id: 'pl' });
    await db.observations.put({ id: 'o1', farm_id: F, note: 'n' });
    await pull(db, tr([page([], 'w0', false, true)]), F);
    expect(await ids(db, 'jobs')).toEqual([]);
    expect(await db.job_harvest.get('h1')).toBeTruthy(); expect(await db.observations.get('o1')).toBeTruthy(); expect(await db.parcels.get('pa')).toBeTruthy();
  });

  it('keeps what this phone still has something to say about: unsent, refused, and refused-then-seen records', async () => {
    const db = await phone();
    await putMany(db, [{ table: 'jobs', row: { ...job('j1'), note: 'done on the phone' }, op: 'update' }]);   // pending
    await putMany(db, [{ table: 'job_plantings', row: jp('jp1', 'j1'), op: 'update' }]);
    await db.outbox.filter((o) => o.row_id === 'jp1').modify({ status: 'rejected', code: '42501', reason: 'x' });
    await putMany(db, [{ table: 'products', row: product('pr1'), op: 'update' }]);
    await db.outbox.filter((o) => o.row_id === 'pr1').modify({ status: 'dismissed' });
    await pull(db, tr([page(keep2, 'w2', false, true)]), F);
    expect(await ids(db, 'jobs')).toEqual(['j1', 'j2']); expect(await ids(db, 'job_plantings')).toEqual(['jp1', 'jp2']); expect(await ids(db, 'products')).toEqual(['pr1', 'pr2']);
  });

  it('a spray the phone itself wrote (it has an outbox entry, even an acked one) is never removed; only a spray that came from the server is', async () => {
    const db = await phone();
    await putMany(db, [{ table: 'job_spray', row: spray('mine', 'j1'), op: 'insert' }]);
    await db.outbox.filter((o) => o.row_id === 'mine').modify({ status: 'acked' });
    await pull(db, tr([page(keep2, 'w2', false, true)]), F);
    expect(await ids(db, 'job_spray')).toEqual(['mine', 's2']);   // s1 (from the server) went; «mine» stays
  });

  it('the append-only guard is open only for that eviction: a direct delete afterwards still throws', async () => {
    const db = await phone();
    await pull(db, tr([page(keep2, 'w2', false, true)]), F);
    await expect(db.job_spray.delete('s2')).rejects.toThrow(/append-only/);
    await expect(db.job_spray.update('s2', { note: 'x' })).rejects.toThrow(/append-only/);
  });

  it('a reset over several pages keeps every row of every page', async () => {
    const db = await phone();
    await pull(db, tr([page([entry('jobs', job('j2'))], 'w2', true, true), page([entry('jobs', job('j3'))], 'w2')]), F);
    expect(await ids(db, 'jobs')).toEqual(['j2', 'j3']);
  });

  it('a reset cut short by a network error is finished by the next pull (the pages already seen are remembered)', async () => {
    const db = await phone();
    await expect(pull(db, tr([page([entry('jobs', job('j2'))], 'w2', true, true), new Error('offline')]), F)).rejects.toThrow('offline');
    expect(await ids(db, 'jobs')).toEqual(['j1', 'j2']);   // nothing is removed before the whole reset is read
    await pull(db, tr([page([entry('jobs', job('j3'))], 'w2')]), F);   // the next round: no reset flag any more, but the reset is still open
    expect(await ids(db, 'jobs')).toEqual(['j2', 'j3']);
    expect(await db.settings.get(`reset_seen:${F}`)).toBeUndefined();   // finished: the memory is gone
  });
});

describe('where the reconcile must NOT run', () => {
  it('an owner phone (the cursor says «owner») removes nothing, whatever a reset shows', async () => {
    const db = await phone();
    await pull(db, tr([page(keep2, 'owner', false, true)]), F);
    expect(await ids(db, 'jobs')).toEqual(['j1', 'j2']); expect(await ids(db, 'job_spray')).toEqual(['s1', 's2']);
  });

  it('a pull without a reset removes nothing (a job missing from a normal page is simply unchanged)', async () => {
    const db = await phone();
    await pull(db, tr([page([entry('jobs', job('j2'))], 'w2')]), F);
    expect(await ids(db, 'jobs')).toEqual(['j1', 'j2']);
  });

  it('a cursor with no readable view removes nothing', async () => {
    const db = await phone();
    const odd: PullAnswer = { rows: [], more: false, reset: true, cursor: null };
    await pull(db, tr([odd]), F);
    expect(await ids(db, 'jobs')).toEqual(['j1', 'j2']);
  });

  it('another farm\'s rows are never touched', async () => {
    const db = await phone();
    await db.jobs.put({ id: 'other', farm_id: 'another-farm' });
    await pull(db, tr([page(keep2, 'w2', false, true)]), F);
    expect(await db.jobs.get('other')).toBeTruthy();
  });
});
