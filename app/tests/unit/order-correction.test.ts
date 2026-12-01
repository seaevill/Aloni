import { describe, expect, it } from 'vitest';
import type { KlouvesOrders } from '../../src/orders/klouves';
import { addCustomerOrder, cancelLocalOrder, correctLocalOrder, ordersOfCustomer, weekCratesByClient } from '../../src/orders/customers';
import { dispatchDay } from '../../src/orders/dispatch';
import { tomorrowBoard } from '../../src/orders/tomorrow';

// hata-76, the phone-only path (before the server tables are on): the orders are a sum per day × client × product, so a correction sets that sum and a cancel removes it from the sums and keeps a record of what was cancelled.
const EMPTY: KlouvesOrders = { products: [], weeks: {}, skipped: 0, days: {}, clients: [] };
const typed = (crates: string, day = '2026-11-23') => { const r = addCustomerOrder(EMPTY, {}, { customerId: 'c1', customerName: 'Μαρία', slug: 'spinach', cropName: 'Σπανάκι', day, crates }); if (!r.ok) throw new Error('fixture'); return r; };
const line = { d: '2026-11-23', client: 'own:c1', product: 'own-crop:spinach' };

describe('phone-only orders: correct and cancel', () => {
  it('a line says which client and product it is, so it can be targeted', () => {
    const r = typed('100');
    expect(ordersOfCustomer(r.orders, r.map, 'c1')).toEqual([{ d: '2026-11-23', slug: 'spinach', n: 100, client: 'own:c1', product: 'own-crop:spinach' }]);
  });
  it('100 corrected to 3 is 3 on the line, the week, the board and the dispatch (never 103)', () => {
    const r = typed('100');
    const c = correctLocalOrder(r.orders, line, '3');
    expect(c.ok).toBe(true);
    if (!c.ok) return;
    expect(ordersOfCustomer(c.orders, r.map, 'c1').map((l) => l.n)).toEqual([3]);
    expect(weekCratesByClient(c.orders, '2026-11-23').get('own:c1')).toBe(3);
    expect(tomorrowBoard(c.orders, r.map, '2026-11-23').ordered).toEqual({ spinach: 3 });
    expect(dispatchDay(c.orders, r.map, '2026-11-23')[0]?.total).toBe(3);
    expect(r.orders.days?.['2026-11-23']?.['own:c1']?.['own-crop:spinach']).toBe(100);     // the input is not mutated
  });
  it('a count that is not a whole number above 0, or a line that is not there, is refused', () => {
    const r = typed('100');
    for (const bad of ['', '0', '-97', '2,5', 'x']) expect(correctLocalOrder(r.orders, line, bad)).toEqual({ ok: false, reason: 'crates' });
    expect(correctLocalOrder(r.orders, { ...line, d: '2026-11-24' }, '3')).toEqual({ ok: false, reason: 'missing' });
    expect(cancelLocalOrder(r.orders, { ...line, product: 'x' })).toEqual({ ok: false, reason: 'missing' });
  });
  it('a cancel takes the line off the board, the dispatch and the week, and keeps it in the list of cancelled lines', () => {
    const r = typed('100');
    const c = cancelLocalOrder(r.orders, line);
    expect(c.ok).toBe(true);
    if (!c.ok) return;
    expect(tomorrowBoard(c.orders, r.map, '2026-11-23').hasOrders).toBe(false);
    expect(dispatchDay(c.orders, r.map, '2026-11-23')).toEqual([]);
    expect(weekCratesByClient(c.orders, '2026-11-23').get('own:c1')).toBeUndefined();
    expect(c.orders.cancelled).toEqual([{ d: '2026-11-23', client: 'own:c1', product: 'own-crop:spinach', n: 100 }]);
    expect(ordersOfCustomer(c.orders, r.map, 'c1')).toEqual([]);
  });
  it('another line of the same client and day is left alone', () => {
    const a = typed('5'); const b = addCustomerOrder(a.orders, a.map, { customerId: 'c1', customerName: 'Μαρία', slug: 'rocket', cropName: 'Ρόκα', day: '2026-11-23', crates: '7' });
    if (!b.ok) throw new Error('fixture');
    const c = cancelLocalOrder(b.orders, line);
    expect(c.ok && dispatchDay(c.orders, b.map, '2026-11-23')[0]?.total).toBe(7);
  });
});
