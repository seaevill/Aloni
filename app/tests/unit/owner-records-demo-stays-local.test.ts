import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import { DEMO_FARM_ID } from '../../src/config';
import { serverRecordsOn } from '../../src/owner-records/mode';
import { loadOrders, mapKey, ordersKey } from '../../src/orders/store';
import { addCustomerOrder } from '../../src/orders/customers';
import { putLocal } from '../../src/repo';
import { READINESS_KEY } from '../../src/settings/readiness';
import { TEST_FARM_ID as F, newDb } from '../helpers/factories';

// hata-165 (safety rule 4): the Demo farm never moves to the server tables, even after the owner confirmed 0037 for the real farm. Fictional data only.
const EMPTY = { products: [], weeks: {}, skipped: 0, days: {}, clients: [] };
async function farmWithOwnOrder(farm: string) {
  const db = await newDb();
  await db.crops.put({ id: `crop-${farm}`, farm_id: farm, slug: 'parsley', name: 'Μαϊντανός' });
  await putLocal(db, READINESS_KEY, { migration: '0037' });
  await putLocal(db, `customers:${farm}`, [{ id: 'cu1', name: 'Μαρία', phone: '69', note: '' }]);
  const added = addCustomerOrder(EMPTY, {}, { customerId: 'cu1', customerName: 'Μαρία', slug: 'parsley', cropName: 'Μαϊντανός', day: '2026-11-23', crates: '12' });
  if (!added.ok) throw new Error('setup');
  await putLocal(db, ordersKey(farm), added.orders); await putLocal(db, mapKey(farm), added.map);
  return { db, before: JSON.stringify((await db.settings.get(ordersKey(farm)))?.value) };
}
const tables = async (db: Awaited<ReturnType<typeof newDb>>) => ({ customers: await db.customers.count(), orders: await db.customer_orders.count(), outbox: await db.outbox.count() });

describe('the Demo farm stays on this phone when 0037 is confirmed', () => {
  it('the server mode is off for the Demo farm and on for a real one', async () => {
    const { db } = await farmWithOwnOrder(F);
    expect(await serverRecordsOn(db, DEMO_FARM_ID)).toBe(false);
    expect(await serverRecordsOn(db, F)).toBe(true);
  });
  it('loadOrders on the Demo farm moves nothing: the local file is untouched, the board keeps its order, no server rows, outbox 0', async () => {
    const { db, before } = await farmWithOwnOrder(DEMO_FARM_ID);
    const r = await loadOrders(db, DEMO_FARM_ID);
    expect(JSON.stringify((await db.settings.get(ordersKey(DEMO_FARM_ID)))?.value)).toBe(before);
    expect(JSON.stringify(r.orders)).toBe(before);
    expect(await db.settings.get(`owner_records_moved:${DEMO_FARM_ID}`)).toBeUndefined();
    expect(await tables(db)).toEqual({ customers: 0, orders: 0, outbox: 0 });
  });
  it('escape: a real farm still moves its own order to the server tables and empties the local file', async () => {
    const { db } = await farmWithOwnOrder(F);
    await loadOrders(db, F);
    expect(await tables(db)).toMatchObject({ customers: 1, orders: 1 });
    expect(JSON.stringify((await db.settings.get(ordersKey(F)))?.value)).not.toContain('own:cu1');
  });
});
