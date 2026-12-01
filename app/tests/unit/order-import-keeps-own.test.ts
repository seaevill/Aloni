import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import type { KlouvesOrders } from '../../src/orders/klouves';
import { addCustomerOrder, cancelLocalOrder, correctLocalOrder, ordersOfCustomer, weekCratesByClient } from '../../src/orders/customers';
import { importOrders, loadOrders, saveOrders } from '../../src/orders/store';
import { dispatchDay } from '../../src/orders/dispatch';
import { orderLines } from '../../src/ui/Customers';
import { newDb } from '../helpers/factories';

// hata-80: a new Κλούβες import used to replace the whole order file, so the lines cancelled on this phone (and the lines typed on it) vanished. Now the import is the Κλούβες part; the phone's own part is carried over.
const EMPTY: KlouvesOrders = { products: [], weeks: {}, skipped: 0, days: {}, clients: [] };
const imported: KlouvesOrders = { products: [{ id: 'p1', name: 'Σπανάκι' }], weeks: { '2026-11-16': { p1: 9 } }, skipped: 0, days: { '2026-11-17': { k1: { p1: 9 } } }, clients: [{ id: 'k1', name: 'Κ' }] };
const add = (o: KlouvesOrders, m: Record<string, string>, slug: string, day: string, crates: string) => { const r = addCustomerOrder(o, m, { customerId: 'c1', customerName: 'Μαρία', slug, cropName: slug, day, crates }); if (!r.ok) throw new Error('fixture'); return r; };
const line = { d: '2026-11-23', client: 'own:c1', product: 'own-crop:spinach' };

describe('an import keeps what was typed and cancelled on this phone', () => {
  it('the cancelled list survives the import and the client page still shows it', async () => {
    const db = await newDb();
    const a = add(EMPTY, {}, 'spinach', '2026-11-23', '100');
    const c = cancelLocalOrder(a.orders, line); if (!c.ok) throw new Error('fixture');
    await saveOrders(db, 'f', c.orders, a.map);
    const out = await importOrders(db, 'f', imported, { ...a.map, p1: 'spinach' });      // the screen keeps the earlier crop map when it imports
    expect(out.cancelled).toEqual([{ d: '2026-11-23', client: 'own:c1', product: 'own-crop:spinach', n: 100 }]);
    expect((await loadOrders(db, 'f')).orders?.cancelled).toHaveLength(1);
    const map = (await loadOrders(db, 'f')).map;
    expect(orderLines('c1', out, map, false, [], [], (s) => s).map((l) => l.status)).toEqual(['cancelled']);
  });
  it('an own line typed on the phone stays, in the day list, the week sum and the dispatch; the import part is the new one', async () => {
    const db = await newDb();
    const a = add(EMPTY, {}, 'rocket', '2026-11-17', '4');          // same week as the import
    await saveOrders(db, 'f', { ...a.orders, products: [...a.orders.products, { id: 'old', name: 'Παλιό' }], days: { ...a.orders.days, '2026-11-10': { k9: { old: 3 } } } }, a.map);
    const out = await importOrders(db, 'f', imported, { p1: 'spinach' });
    expect(ordersOfCustomer(out, { ...a.map, p1: 'spinach' }, 'c1').map((l) => [l.d, l.n])).toEqual([['2026-11-17', 4]]);
    expect(weekCratesByClient(out, '2026-11-17').get('own:c1')).toBe(4);
    expect(out.weeks['2026-11-16']).toEqual({ p1: 9, 'own-crop:rocket': 4 });
    expect(out.days?.['2026-11-10']).toBeUndefined();                // the old imported day is replaced by the new import, as before
    expect(dispatchDay(out, { ...a.map, p1: 'spinach' }, '2026-11-17').map((c) => c.name).sort()).toEqual(['Κ', 'Μαρία']);
    expect(out.clients?.map((c) => c.id)).toEqual(['k1', 'own:c1']);
  });
  it('a corrected line keeps its corrected number, and a second import does not double it', async () => {
    const db = await newDb();
    const a = add(EMPTY, {}, 'spinach', '2026-11-23', '100');
    const c = correctLocalOrder(a.orders, line, '3'); if (!c.ok) throw new Error('fixture');
    await saveOrders(db, 'f', c.orders, a.map);
    await importOrders(db, 'f', imported, { p1: 'spinach' });
    const out = await importOrders(db, 'f', imported, { p1: 'spinach' });
    expect(out.days?.['2026-11-23']?.['own:c1']?.['own-crop:spinach']).toBe(3);
    expect(out.weeks['2026-11-23']?.['own-crop:spinach']).toBe(3);
  });
  it('with no earlier file the import is saved as it is', async () => {
    const db = await newDb();
    expect(await importOrders(db, 'f', imported, { p1: 'spinach' })).toEqual(imported);
  });
});

describe('the cancelled lines on the server path', () => {
  it('lines cancelled on the phone before the move are still listed, read-only', () => {
    const o: KlouvesOrders = { ...EMPTY, cancelled: [{ d: '2026-11-23', client: 'own:c1', product: 'own-crop:spinach', n: 100 }] };
    const lines = orderLines('c1', o, { 'own-crop:spinach': 'spinach' }, true, [], [], (s) => s);
    expect(lines).toEqual([expect.objectContaining({ status: 'cancelled', n: 100, own: false })]);
  });
});

describe('a correction across the week boundary', () => {
  it('a Sunday line corrected stays in its own week (and the next Monday is untouched)', () => {
    const a = add(add(EMPTY, {}, 'spinach', '2026-11-22', '10').orders, { 'own-crop:spinach': 'spinach' }, 'spinach', '2026-11-23', '5');   // Sunday, then Monday
    const c = correctLocalOrder(a.orders, { d: '2026-11-22', client: 'own:c1', product: 'own-crop:spinach' }, '2');
    if (!c.ok) throw new Error('fixture');
    expect(c.orders.weeks['2026-11-16']?.['own-crop:spinach']).toBe(2);
    expect(c.orders.weeks['2026-11-23']?.['own-crop:spinach']).toBe(5);
    expect(weekCratesByClient(c.orders, '2026-11-22').get('own:c1')).toBe(2);
    expect(weekCratesByClient(c.orders, '2026-11-23').get('own:c1')).toBe(5);
  });
});
