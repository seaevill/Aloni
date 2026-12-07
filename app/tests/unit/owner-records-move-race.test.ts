import 'fake-indexeddb/auto';
import { describe, expect, it, vi } from 'vitest';
import { AppDB } from '../../src/db/schema';
import { READ_CAP_MS } from '../../src/ui/useRead';
import { moveLocalOwnerRecords } from '../../src/owner-records/migrate';
import { loadOrders, mapKey, ordersKey } from '../../src/orders/store';
import { addCustomerOrder } from '../../src/orders/customers';
import { putLocal } from '../../src/repo';
import { READINESS_KEY } from '../../src/settings/readiness';
import { TEST_FARM_ID as F, newDb } from '../helpers/factories';

// hata-151: several readers (Customers, Today, Orders, the worker card) call the one-time local -> server move at the same time. Fictional data only.
const EMPTY = { products: [], weeks: {}, skipped: 0, days: {}, clients: [] };
async function localFarm(opts: { customers: boolean; orders: boolean }) {
  const db = await newDb();
  await db.crops.put({ id: 'crop-1', farm_id: F, slug: 'parsley', name: 'Μαϊντανός' });
  await db.workers.put({ id: 'w1', farm_id: F, name: 'Γιώργος' });
  await putLocal(db, READINESS_KEY, { migration: '0037' });
  if (opts.customers) await putLocal(db, `customers:${F}`, [{ id: 'cu1', name: 'Μαρία', phone: '69', note: '' }, { id: 'cu2', name: 'Νίκος', phone: '', note: '' }]);
  if (opts.orders) {
    const added = addCustomerOrder(EMPTY, {}, { customerId: 'cu1', customerName: 'Μαρία', slug: 'parsley', cropName: 'Μαϊντανός', day: '2026-11-23', crates: '12' });
    if (!added.ok) throw new Error('setup');
    await putLocal(db, ordersKey(F), added.orders); await putLocal(db, mapKey(F), added.map);
  }
  await putLocal(db, `worker_card:${F}:w1`, { surname: 'Π', phone: '70' });
  return db;
}
const counts = async (db: Awaited<ReturnType<typeof newDb>>) => ({ customers: await db.customers.count(), orders: await db.customer_orders.count(), cards: await db.worker_cards.count(), moved: (await db.settings.get(`owner_records_moved:${F}`)) !== undefined });

describe('the one-time move runs once even when several readers start it together', () => {
  it('customers + orders: three concurrent moves reject nothing and write every row exactly once', async () => {
    const db = await localFarm({ customers: true, orders: true });
    const res = await Promise.allSettled([moveLocalOwnerRecords(db, F), moveLocalOwnerRecords(db, F), moveLocalOwnerRecords(db, F)]);
    expect(res.filter((r) => r.status === 'rejected').map((r) => String((r as PromiseRejectedResult).reason))).toEqual([]);
    expect(await counts(db)).toEqual({ customers: 2, orders: 1, cards: 1, moved: true });
  });
  it('worker card only (no customers): concurrent moves do not duplicate the card under new ids', async () => {
    const db = await localFarm({ customers: false, orders: false });
    await Promise.allSettled([moveLocalOwnerRecords(db, F), moveLocalOwnerRecords(db, F)]);
    expect(await counts(db)).toEqual({ customers: 0, orders: 0, cards: 1, moved: true });
  });
  it('orders whose customer is not in the local list: concurrent moves do not duplicate the order', async () => {
    const db = await localFarm({ customers: false, orders: true });
    await Promise.allSettled([moveLocalOwnerRecords(db, F), moveLocalOwnerRecords(db, F)]);
    expect(await counts(db)).toMatchObject({ orders: 1, moved: true });
  });
  it('the readers (loadOrders called together) all resolve and see the same one order', async () => {
    const db = await localFarm({ customers: true, orders: true });
    const res = await Promise.allSettled([loadOrders(db, F), loadOrders(db, F), loadOrders(db, F)]);
    expect(res.map((r) => r.status)).toEqual(['fulfilled', 'fulfilled', 'fulfilled']);
    expect(await counts(db)).toEqual({ customers: 2, orders: 1, cards: 1, moved: true });
  });
  it('a move that fails midway writes nothing, every joined caller rejects, the local file stays, and the retry writes 1/1/1 rows', async () => {
    const db = await localFarm({ customers: true, orders: true });
    const hook = (): void => { throw new Error('refused'); };
    db.worker_cards.hook('creating', hook);                                       // the LAST step of the move fails
    const res = await Promise.allSettled([moveLocalOwnerRecords(db, F), moveLocalOwnerRecords(db, F)]);
    expect(res.map((r) => r.status)).toEqual(['rejected', 'rejected']);
    expect(await counts(db)).toEqual({ customers: 0, orders: 0, cards: 0, moved: false });
    expect(await db.outbox.count()).toBe(0);
    expect(JSON.stringify((await db.settings.get(ordersKey(F)))?.value)).toContain('own:cu1');   // the local file is intact
    db.worker_cards.hook('creating').unsubscribe(hook);
    expect(await moveLocalOwnerRecords(db, F)).toBe(true);                         // a later caller can start a run after a rejected one
    expect(await counts(db)).toEqual({ customers: 2, orders: 1, cards: 1, moved: true });
    expect(await moveLocalOwnerRecords(db, F)).toBe(false);
  });
  it('a run that hangs never traps a later caller: after the read cap the retry starts a fresh run and moves once', async () => {
    const db = await localFarm({ customers: true, orders: true });
    const get = db.settings.get.bind(db.settings);
    let hung = false;
    (db.settings as unknown as { get: unknown }).get = (k: unknown, ...r: unknown[]) => (!hung && k === `owner_records_moved:${F}` ? ((hung = true), new Promise(() => undefined)) : (get as (...a: unknown[]) => unknown)(k, ...r));
    const now = Date.now();
    const stuck = moveLocalOwnerRecords(db, F); void stuck;
    const spy = vi.spyOn(Date, 'now').mockReturnValue(now + READ_CAP_MS + 1);
    expect(await moveLocalOwnerRecords(db, F)).toBe(true);
    spy.mockRestore();
    expect(await counts(db)).toEqual({ customers: 2, orders: 1, cards: 1, moved: true });
  });
  it('a second tab (its own copy of the module, so no shared run) re-reads the marker inside the transaction and does not repeat the move', async () => {
    const db = await localFarm({ customers: true, orders: true });
    vi.resetModules();
    const other = await import('../../src/owner-records/migrate');
    const db2 = new AppDB(db.name); await db2.open();
    const res = await Promise.allSettled([moveLocalOwnerRecords(db, F), other.moveLocalOwnerRecords(db2, F)]);
    expect(res.map((r) => r.status)).toEqual(['fulfilled', 'fulfilled']);
    expect(await counts(db)).toEqual({ customers: 2, orders: 1, cards: 1, moved: true });
    db2.close();
  });
});
