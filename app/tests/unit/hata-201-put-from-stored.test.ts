import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import type { Row } from '../../src/db/schema';
import { put, putFromStored } from '../../src/repo';
import { TEST_FARM_ID as F, newDb } from '../helpers/factories';

// hata-201: the read, the check and the write are ONE transaction, so a change that arrives while the order is being changed is never overwritten with the older row.
const order: Row = { id: 'o1', farm_id: F, crates_str: '12', status: 'open' };
const correct = (at: Row | undefined): Row | undefined => (at?.status === 'open' ? { ...at, crates_str: '7' } : undefined);

describe('putFromStored', () => {
  it('another write started right after it lands AFTER it, never between its read and its write', async () => {
    const db = await newDb();
    await put(db, 'customer_orders', order, 'insert');
    const mine = putFromStored(db, 'customer_orders', 'o1', correct);
    const theirs = db.customer_orders.put({ ...order, status: 'cancelled' });   // as a pull writes it
    await Promise.all([mine, theirs]);
    expect((await db.customer_orders.get('o1'))?.status).toBe('cancelled');
  });

  it('writes the built row and queues it once; `undefined` writes and queues nothing', async () => {
    const db = await newDb();
    await put(db, 'customer_orders', order, 'insert');
    await putFromStored(db, 'customer_orders', 'o1', correct);
    expect(await db.customer_orders.get('o1')).toMatchObject({ crates_str: '7', status: 'open' });
    expect((await db.outbox.toArray()).map((o) => o.op).sort()).toEqual(['insert', 'update']);
    await putFromStored(db, 'customer_orders', 'o1', () => undefined);
    await putFromStored(db, 'customer_orders', 'missing', correct);
    expect(await db.outbox.count()).toBe(2);
    expect(await db.customer_orders.count()).toBe(1);
  });

  it('the row is not written when its outbox entry cannot be (both or neither)', async () => {
    const db = await newDb();
    await put(db, 'customer_orders', order, 'insert');
    db.outbox.hook('creating', () => { throw new Error('queue refused by the test'); });
    await expect(putFromStored(db, 'customer_orders', 'o1', correct)).rejects.toThrow();
    expect((await db.customer_orders.get('o1'))?.crates_str).toBe('12');
  });
});
