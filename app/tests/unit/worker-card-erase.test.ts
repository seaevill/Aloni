import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import { DEMO_FARM_ID } from '../../src/config';
import { TEST_FARM_ID, newDb } from '../helpers/factories';
import { archiveWorker, eraseWorkerCard, restoreWorkerCard, unarchiveWorker } from '../../src/workers/card-erase';
import { put } from '../../src/repo';
import { markAcked } from '../../src/repo/sync-apply';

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

// ev-51 (security review F5): an ACKED outbox entry used to keep its whole payload for ever, so the surname and phone typed on a card (and every customer phone) stayed in IndexedDB after the card was erased.
describe('erasing a card leaves the erased values nowhere on the phone (ev-51)', () => {
  const SURNAME = 'Ξενοφωντίδης'; const PHONE = '6977123456';
  const everything = async (db: Awaited<ReturnType<typeof newDb>>): Promise<string> => {
    const parts: string[] = [];
    for (const t of db.tables) parts.push(t.name, JSON.stringify(await t.toArray()));
    return parts.join('\n');
  };

  it('scans every store: the old acked, the old pending and the new queued payloads carry neither surname nor phone', async () => {
    const db = await newDb();
    const card = { id: 'c1', farm_id: TEST_FARM_ID, worker_id: W, surname: SURNAME, phone: PHONE, created_at: '2026-11-22T10:00:00.000Z', updated_at: '2026-11-22T10:00:00.000Z', deleted_at: null };
    await put(db, 'worker_cards', card, 'insert');
    const first = await db.outbox.toArray();
    await markAcked(db, first.map((o) => o.op_id));                                           // the server has it: old acked payload
    await put(db, 'worker_cards', { ...card, phone: '6977999999', updated_at: '2026-11-23T10:00:00.000Z' }, 'update');   // an edit still waiting: old pending payload
    expect(await everything(db)).toContain(SURNAME);                                          // sanity: the values really are on the phone before the erase
    await eraseWorkerCard(db, TEST_FARM_ID, W, now);
    const all = await everything(db);
    for (const v of [SURNAME, PHONE, '6977999999']) expect(all).not.toContain(v);
    const pending = (await db.outbox.toArray()).filter((o) => o.status === 'pending');
    expect(pending.length).toBeGreaterThan(0);                                                // the pending ops are still there to be sent (only the personal values are blanked)
  });

  it('a card op acked before ev-51 (payload still there) loses exactly this worker\'s surname and phone, nothing else (targeted, part of the card erase)', async () => {
    const db = await newDb();
    const old = { id: 'c1', farm_id: TEST_FARM_ID, worker_id: W, surname: SURNAME, phone: PHONE };
    const keep = { id: 'c2', farm_id: TEST_FARM_ID, worker_id: OTHER, surname: 'Άλλος', phone: '6922222222' };
    const at = '2026-11-22T10:00:00Z';
    await db.outbox.bulkAdd([
      { op_id: 'a1', farm_id: TEST_FARM_ID, table: 'worker_cards', row_id: 'c1', op: 'insert', row: old, device_id: 'd', actor_id: 'a', at, status: 'acked' },
      { op_id: 'a2', farm_id: TEST_FARM_ID, table: 'worker_cards', row_id: 'c2', op: 'insert', row: keep, device_id: 'd', actor_id: 'a', at, status: 'acked' },
    ]);
    await eraseWorkerCard(db, TEST_FARM_ID, W, now);
    const a1 = (await db.outbox.get('a1'))!; const a2 = (await db.outbox.get('a2'))!;
    expect(JSON.stringify(a1)).not.toMatch(new RegExp(`${SURNAME}|${PHONE}`));
    expect(a1.row).toMatchObject({ id: 'c1', worker_id: W });   // the rest of the payload is untouched
    expect(a2.row).toEqual(keep);                               // another worker's old payload is untouched
  });

  it('only the erased worker: another worker\'s card payloads stay as they are', async () => {
    const db = await newDb();
    const base = { farm_id: TEST_FARM_ID, created_at: '2026-11-22T10:00:00.000Z', updated_at: '2026-11-22T10:00:00.000Z', deleted_at: null };
    await put(db, 'worker_cards', { ...base, id: 'c1', worker_id: W, surname: SURNAME, phone: PHONE }, 'insert');
    await put(db, 'worker_cards', { ...base, id: 'c2', worker_id: OTHER, surname: 'Άλλος', phone: '6922222222' }, 'insert');
    await eraseWorkerCard(db, TEST_FARM_ID, W, now);
    const mine = (await db.outbox.toArray()).find((o) => o.row_id === 'c2')!;
    expect(mine.status).toBe('pending');
    expect(mine.row).toMatchObject({ surname: 'Άλλος', phone: '6922222222' });
  });
});

// hata-143g: the roster row and the card erase are ONE transaction.
describe('archiveWorker / unarchiveWorker', () => {
  const worker = { id: W, farm_id: TEST_FARM_ID, name: 'Γιώργος', created_at: '2026-11-22T10:00:00.000Z', updated_at: '2026-11-22T10:00:00.000Z', deleted_at: null };
  const card = { id: 'c1', farm_id: TEST_FARM_ID, worker_id: W, surname: 'Παπαδόπουλος', phone: '6911111111', created_at: '2026-11-22T10:00:00.000Z', updated_at: '2026-11-22T10:00:00.000Z', deleted_at: null };
  async function seeded() { const db = await newDb(); await db.workers.put(worker); await db.worker_cards.put(card); await db.settings.put({ key: localKey(TEST_FARM_ID, W), value: { surname: 'Παπαδόπουλος', phone: '6911111111' } }); return db; }

  it('a refused card write leaves the worker, the card, the local key and the outbox exactly as they were; a retry then does both and the undo restores both', async () => {
    const db = await seeded();
    const refuse = (): never => { throw new Error('write refused'); };
    db.worker_cards.hook('updating', refuse);
    await expect(archiveWorker(db, worker, now)).rejects.toThrow('write refused');
    expect((await db.workers.get(W))?.deleted_at).toBeNull();
    expect(await db.worker_cards.get('c1')).toMatchObject({ surname: 'Παπαδόπουλος', phone: '6911111111', deleted_at: null });
    expect((await db.settings.get(localKey(TEST_FARM_ID, W)))?.value).toEqual({ surname: 'Παπαδόπουλος', phone: '6911111111' });
    expect(await db.outbox.count()).toBe(0);
    db.worker_cards.hook('updating').unsubscribe(refuse);
    const gone = await archiveWorker(db, worker, now);
    expect((await db.workers.get(W))?.deleted_at).toBe(now);
    expect(await db.worker_cards.get('c1')).toMatchObject({ surname: null, phone: null, deleted_at: now });
    expect(await db.settings.get(localKey(TEST_FARM_ID, W))).toBeUndefined();
    await unarchiveWorker(db, worker, gone, '2026-12-01T09:00:05.000Z');
    expect((await db.workers.get(W))?.deleted_at).toBeNull();
    expect(await db.worker_cards.get('c1')).toMatchObject({ surname: 'Παπαδόπουλος', phone: '6911111111', deleted_at: null });
    expect((await db.settings.get(localKey(TEST_FARM_ID, W)))?.value).toEqual({ surname: 'Παπαδόπουλος', phone: '6911111111' });
  });
});
