import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import { moveLocalOwnerRecords } from '../../src/owner-records/migrate';
import { loadCustomers } from '../../src/ui/Customers';
import { addCustomerOrder } from '../../src/orders/customers';
import { loadOrders, mapKey, ordersKey } from '../../src/orders/store';
import { tomorrowBoard } from '../../src/orders/tomorrow';
import type { KlouvesOrders } from '../../src/orders/klouves';
import { putLocal } from '../../src/repo';
import { db } from '../../src/db';
import { READINESS_KEY } from '../../src/settings/readiness';
import { TEST_FARM_ID as F } from '../helpers/factories';

// hata-196: a phone customer the server row cannot hold (note over 2000 characters) must stay on the phone, with the orders, and stay visible after the move to 0037. Fictional data only.
const NOTE = 'a'.repeat(2001);
const D = '2026-12-30';
const CUSTOMERS = [{ id: 'cu1', name: 'Πελάτης Δοκιμή', phone: '', note: NOTE }, { id: 'cu2', name: 'Πελάτης Δύο', phone: '', note: '' }];
const EMPTY: KlouvesOrders = { products: [], weeks: {}, skipped: 0, days: {}, clients: [] };

async function phone(marked: boolean): Promise<void> {
  await Promise.all(db.tables.map((t) => t.clear()));
  await putLocal(db, READINESS_KEY, { migration: '0037' });
  await putLocal(db, `customers:${F}`, CUSTOMERS);
  await db.crops.put({ id: 'c-sp', farm_id: F, slug: 'spinach', name: 'Σπανάκι' });
  if (marked) return;
  let orders = EMPTY; let map: Record<string, string> = {};
  for (const [id, crates] of [['cu1', '5'], ['cu2', '3']] as const) {
    const a = addCustomerOrder(orders, map, { customerId: id, customerName: id, slug: 'spinach', cropName: 'Σπανάκι', day: D, crates });
    if (!a.ok) throw new Error('setup');
    orders = a.orders; map = a.map;
  }
  await putLocal(db, ordersKey(F), orders); await putLocal(db, mapKey(F), map);
}
const listed = async () => (await loadCustomers(F, true)).map((c) => [c.id, c.note.length]).sort();
const fileDay = async () => ((await db.settings.get(ordersKey(F)))?.value as KlouvesOrders).days?.[D];
const board = async () => { const r = await loadOrders(db, F); return tomorrowBoard(r.orders, r.map, D).ordered; };
const rows = async () => (await db.customer_orders.toArray()).map((r) => [r.customer_id, r.crates_str]).sort();

describe('hata-196 a customer the move cannot write does not vanish', () => {
  it('is still listed with the whole note, next to the moved one (once each)', async () => {
    await phone(false);
    await moveLocalOwnerRecords(db, F);
    expect((await db.customers.toArray()).map((c) => c.id)).toEqual(['cu2']);
    expect(await listed()).toEqual([['cu1', 2001], ['cu2', 0]]);
  });
  it('the order of that customer is not turned into a server row: it stays in the file and on the board', async () => {
    await phone(false);
    await moveLocalOwnerRecords(db, F);
    await moveLocalOwnerRecords(db, F);
    expect(await rows()).toEqual([['cu2', '3']]);
    expect(await fileDay()).toEqual({ 'own:cu1': { 'own-crop:spinach': 5 } });
    expect((await db.outbox.toArray()).filter((o) => JSON.stringify(o).includes('cu1'))).toEqual([]);
    expect(await board()).toEqual({ spinach: 8 });
  });
  it('a phone that had already moved (marker set, order line already a local row) shows the customer and counts the order again', async () => {
    await phone(true);
    await putLocal(db, `owner_records_moved:${F}`, '2026-12-28T00:00:00.000Z');
    await db.customer_orders.put({ id: 'o1', farm_id: F, customer_id: 'cu1', crop_id: 'c-sp', crates_str: '5', for_day: D, status: 'open', deleted_at: null });
    expect(await board()).toEqual({ spinach: 5 });
    expect(await listed()).toEqual([['cu1', 2001]]);   // cu2 was deleted or never synced here: only a customer the move COULD NOT write comes back from the phone list
    expect(await rows()).toEqual([['cu1', '5']]);
  });
  it('a server customer that was removed (deleted_at) does not come back from the phone list', async () => {
    await phone(true);
    await db.customers.put({ id: 'cu1', farm_id: F, name: 'Πελάτης Δοκιμή', deleted_at: '2026-12-28T00:00:00.000Z' });
    expect(await listed()).toEqual([]);
  });
});
