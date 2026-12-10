import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import { moveLocalOwnerRecords } from '../../src/owner-records/migrate';
import { loadOrders, mapKey, ordersKey } from '../../src/orders/store';
import { addCustomerOrder } from '../../src/orders/customers';
import { tomorrowBoard } from '../../src/orders/tomorrow';
import type { KlouvesOrders } from '../../src/orders/klouves';
import { putLocal } from '../../src/repo';
import { READINESS_KEY } from '../../src/settings/readiness';
import { TEST_FARM_ID as F, newDb } from '../helpers/factories';

// op-3a (B6, B7): an own order the phone cannot move to the server yet is KEPT in the local file and moved by a later run, exactly once; a server order whose crop row is missing on the phone is counted in the existing «not counted» note. Fictional data only.
const D = '2026-12-11';
const EMPTY: KlouvesOrders = { products: [], weeks: {}, skipped: 0, days: {}, clients: [] };
async function phone(lines: Array<{ slug: string; name: string; crates: string }>, crops: Array<{ id: string; slug: string; name: string }>) {
  const db = await newDb();
  await putLocal(db, READINESS_KEY, { migration: '0037' });
  await putLocal(db, `customers:${F}`, [{ id: 'cu1', name: 'Μαρία', phone: '', note: '' }]);
  let orders = EMPTY; let map: Record<string, string> = {};
  for (const l of lines) { const a = addCustomerOrder(orders, map, { customerId: 'cu1', customerName: 'Μαρία', slug: l.slug, cropName: l.name, day: D, crates: l.crates }); if (!a.ok) throw new Error('setup'); orders = a.orders; map = a.map; }
  await putLocal(db, ordersKey(F), orders); await putLocal(db, mapKey(F), map);
  for (const c of crops) await db.crops.put({ id: c.id, farm_id: F, slug: c.slug, name: c.name });
  return db;
}
const localOwn = async (db: Awaited<ReturnType<typeof newDb>>) => ((await db.settings.get(ordersKey(F)))?.value as KlouvesOrders).days?.[D]?.['own:cu1'];

describe('B7 the one-time move never drops an own order line it did not write to the server', () => {
  it('no crop row on the phone: the line stays in the local file, nothing is written, the screens still see it', async () => {
    const db = await phone([{ slug: 'parsley', name: 'Μαϊντανός', crates: '12' }], []);
    await moveLocalOwnerRecords(db, F);
    expect(await db.customer_orders.count()).toBe(0);
    expect(await localOwn(db)).toEqual({ 'own-crop:parsley': 12 });
    const r = await loadOrders(db, F);
    expect(tomorrowBoard(r.orders, r.map, D).ordered.parsley).toBe(12);
  });
  it('when the crop row arrives, a later run moves the line exactly once (a third run adds nothing)', async () => {
    const db = await phone([{ slug: 'parsley', name: 'Μαϊντανός', crates: '12' }], []);
    await moveLocalOwnerRecords(db, F);
    await db.crops.put({ id: 'crop-1', farm_id: F, slug: 'parsley', name: 'Μαϊντανός' });
    await moveLocalOwnerRecords(db, F);
    await moveLocalOwnerRecords(db, F);
    const rows = await db.customer_orders.toArray();
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ customer_id: 'cu1', crop_id: 'crop-1', crates_str: '12', for_day: D, status: 'open' });
    expect((await db.outbox.toArray()).filter((o) => o.table === 'customer_orders')).toHaveLength(1);
    expect(await localOwn(db)).toBeUndefined();
    expect(await db.customers.count()).toBe(1);          // the customer and the marker part ran once as before
  });
  it('one line resolvable, one not: the first is written once and leaves the file, the second stays and follows later', async () => {
    const db = await phone([{ slug: 'spinach', name: 'Σπανάκι', crates: '5' }, { slug: 'parsley', name: 'Μαϊντανός', crates: '9' }], [{ id: 'c-sp', slug: 'spinach', name: 'Σπανάκι' }]);
    await moveLocalOwnerRecords(db, F);
    expect((await db.customer_orders.toArray()).map((r) => [r.crop_id, r.crates_str])).toEqual([['c-sp', '5']]);
    expect(await localOwn(db)).toEqual({ 'own-crop:parsley': 9 });
    await db.crops.put({ id: 'c-pa', farm_id: F, slug: 'parsley', name: 'Μαϊντανός' });
    await moveLocalOwnerRecords(db, F);
    expect((await db.customer_orders.toArray()).map((r) => [r.crop_id, r.crates_str]).sort()).toEqual([['c-pa', '9'], ['c-sp', '5']]);
    expect(await localOwn(db)).toBeUndefined();
  });
  it('a line the server row cannot hold (a quarter crate) is kept too, not dropped', async () => {
    const db = await phone([{ slug: 'spinach', name: 'Σπανάκι', crates: '5' }], [{ id: 'c-sp', slug: 'spinach', name: 'Σπανάκι' }]);
    const o = (await db.settings.get(ordersKey(F)))!.value as KlouvesOrders;
    o.days![D]!['own:cu1']!['own-crop:spinach'] = 2.5;
    await putLocal(db, ordersKey(F), o);
    await moveLocalOwnerRecords(db, F);
    expect(await db.customer_orders.count()).toBe(0);
    expect(await localOwn(db)).toEqual({ 'own-crop:spinach': 2.5 });
  });
});

describe('B6 a server order whose crop row is missing on the phone is counted in the existing «not counted» note', () => {
  it('the 9 crates are not in a crop figure, but the board says one product is not counted (orders.unmapped / tomorrow.unmapped)', async () => {
    const db = await newDb();
    await putLocal(db, READINESS_KEY, { migration: '0037' });
    await db.crops.put({ id: 'c-sp', farm_id: F, slug: 'spinach', name: 'Σπανάκι' });
    await db.customers.put({ id: 'cu1', farm_id: F, name: 'Μαρία', deleted_at: null });
    await db.customer_orders.bulkPut([
      { id: 'o1', farm_id: F, customer_id: 'cu1', crop_id: 'c-sp', crates_str: '5', for_day: D, status: 'open', deleted_at: null },
      { id: 'o2', farm_id: F, customer_id: 'cu1', crop_id: 'c-missing', crates_str: '9', for_day: D, status: 'open', deleted_at: null },
    ]);
    const { orders, map } = await loadOrders(db, F);
    const b = tomorrowBoard(orders, map, D);
    expect({ ordered: b.ordered, unmapped: b.unmapped, hasOrders: b.hasOrders }).toEqual({ ordered: { spinach: 5 }, unmapped: 1, hasOrders: true });
  });
  it('a missing crop row never gets a crop link made up for it', async () => {
    const db = await newDb();
    await putLocal(db, READINESS_KEY, { migration: '0037' });
    await db.customers.put({ id: 'cu1', farm_id: F, name: 'Μαρία', deleted_at: null });
    await db.customer_orders.put({ id: 'o2', farm_id: F, customer_id: 'cu1', crop_id: 'c-missing', crates_str: '9', for_day: D, status: 'open', deleted_at: null });
    const { map } = await loadOrders(db, F);
    expect(Object.values(map)).toEqual([]);
  });
});

describe('the retry pass leaves a file with no own lines of this phone alone', () => {
  it('imported weekly totals that no day line backs are not rebuilt away', async () => {
    const db = await newDb();
    await putLocal(db, READINESS_KEY, { migration: '0037' });
    const imported: KlouvesOrders = { products: [{ id: 'sp', name: 'Σπανάκι' }], weeks: { '2026-12-07': { sp: 40 } }, skipped: 0, days: { [D]: { k9x2: { sp: 8 } } }, clients: [{ id: 'k9x2', name: 'Πελάτης' }] };
    await putLocal(db, ordersKey(F), imported);
    await moveLocalOwnerRecords(db, F); await moveLocalOwnerRecords(db, F);
    expect((await db.settings.get(ordersKey(F)))?.value).toEqual(imported);
  });
});
