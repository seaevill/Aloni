import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import { DEMO_FARM_ID } from '../../src/config';
import { TEST_FARM_ID, newDb } from '../helpers/factories';
import { eraseWorkerCard, restoreWorkerCard } from '../../src/workers/card-erase';

// hata-16: the privacy notice says «other data is deleted when the working relationship ends». When a worker leaves the roster, what the owner typed on the worker's card (surname, phone) must go;
// the name stays on the (archived) worker row because the spray and harvest records keep pointing at it for 3 years and are never touched.
const now = '2026-12-01T09:00:00.000Z';
const W = '33333333-3333-4333-8333-333333333333';
const OTHER = '44444444-4444-4444-8444-444444444444';
const localKey = (farm: string, id: string): string => `worker_card:${farm}:${id}`;

describe('eraseWorkerCard', () => {
  it('removes the card typed on this phone (before the server records exist) and gives it back for the undo', async () => {
    const db = await newDb();
    await db.settings.put({ key: localKey(TEST_FARM_ID, W), value: { surname: 'Παπαδόπουλος', phone: '6911111111' } });
    await db.settings.put({ key: localKey(TEST_FARM_ID, OTHER), value: { surname: 'Άλλος', phone: '6922222222' } });
    const gone = await eraseWorkerCard(db, TEST_FARM_ID, W, now);
    expect(await db.settings.get(localKey(TEST_FARM_ID, W))).toBeUndefined();
    expect((await db.settings.get(localKey(TEST_FARM_ID, OTHER)))?.value).toEqual({ surname: 'Άλλος', phone: '6922222222' });   // another worker's card is not touched
    await restoreWorkerCard(db, gone, now);
    expect((await db.settings.get(localKey(TEST_FARM_ID, W)))?.value).toEqual({ surname: 'Παπαδόπουλος', phone: '6911111111' });
  });

  it('blanks surname and phone on the server record, marks it deleted and queues the change for the server; the undo brings the old values back', async () => {
    const db = await newDb();
    const card = { id: 'c1', farm_id: TEST_FARM_ID, worker_id: W, surname: 'Παπαδόπουλος', phone: '6911111111', created_at: '2026-11-22T10:00:00.000Z', updated_at: '2026-11-22T10:00:00.000Z', deleted_at: null };
    await db.worker_cards.put(card);
    const gone = await eraseWorkerCard(db, TEST_FARM_ID, W, now);
    const after = await db.worker_cards.get('c1');
    expect(after).toMatchObject({ surname: null, phone: null, deleted_at: now, worker_id: W });
    const queued = await db.outbox.toArray();
    expect(queued).toHaveLength(1);
    expect(queued[0]).toMatchObject({ table: 'worker_cards', row_id: 'c1', op: 'update' });
    expect(JSON.stringify(queued[0]!.row)).not.toMatch(/Παπαδόπουλος|6911111111/);   // the queued change carries no personal data
    await restoreWorkerCard(db, gone, now);
    expect(await db.worker_cards.get('c1')).toMatchObject({ surname: 'Παπαδόπουλος', phone: '6911111111', deleted_at: null });
  });

  it('escape attempt: an already deleted card, another worker\'s card, another farm\'s card and a Demo card are left exactly as they were', async () => {
    const db = await newDb();
    const base = { created_at: '2026-11-22T10:00:00.000Z', updated_at: '2026-11-22T10:00:00.000Z', deleted_at: null };
    await db.worker_cards.bulkPut([
      { ...base, id: 'old', farm_id: TEST_FARM_ID, worker_id: W, surname: null, phone: null, deleted_at: '2026-11-25T10:00:00.000Z' },
      { ...base, id: 'other', farm_id: TEST_FARM_ID, worker_id: OTHER, surname: 'Άλλος', phone: '6922222222' },
      { ...base, id: 'farm2', farm_id: DEMO_FARM_ID, worker_id: W, surname: 'Δοκιμή', phone: '6900000000' },
    ]);
    const gone = await eraseWorkerCard(db, TEST_FARM_ID, W, now);
    expect(gone.rows).toHaveLength(0);
    expect(await db.worker_cards.get('old')).toMatchObject({ deleted_at: '2026-11-25T10:00:00.000Z' });
    expect(await db.worker_cards.get('other')).toMatchObject({ surname: 'Άλλος', phone: '6922222222', deleted_at: null });
    expect(await db.worker_cards.get('farm2')).toMatchObject({ surname: 'Δοκιμή', phone: '6900000000', deleted_at: null });
    expect(await db.outbox.count()).toBe(0);
  });

  it('never touches the spray, harvest or job records of the worker (they are kept at least 3 years)', async () => {
    const db = await newDb();
    await db.workers.put({ id: W, farm_id: TEST_FARM_ID, name: 'Γιώργος', deleted_at: null });
    await db.job_spray.put({ id: 's1', farm_id: TEST_FARM_ID, job_id: 'j1', worker_id: W });
    await db.job_harvest.put({ id: 'h1', farm_id: TEST_FARM_ID, planting_id: 'p1', worker_id: W });
    await eraseWorkerCard(db, TEST_FARM_ID, W, now);
    expect(await db.job_spray.get('s1')).toMatchObject({ worker_id: W });
    expect(await db.job_harvest.get('h1')).toMatchObject({ worker_id: W });
    expect(await db.workers.get(W)).toMatchObject({ name: 'Γιώργος' });
  });

  it('a worker with no card: nothing happens, nothing is queued', async () => {
    const db = await newDb();
    const gone = await eraseWorkerCard(db, TEST_FARM_ID, W, now);
    expect(gone).toEqual({ farm: TEST_FARM_ID, workerId: W, local: undefined, rows: [] });
    expect(await db.outbox.count()).toBe(0);
  });
});
