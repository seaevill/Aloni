import { describe, expect, it } from 'vitest';
import { cardOrders } from '../../src/summary/cut-card';
import type { KlouvesOrders } from '../../src/orders/klouves';

// rk-1 (4b-5): the order number of the «Κοπή σήμερα» card. Today's orders only.
const map = { sp: 'spinach', ro: 'rocket' };
const orders = (day: Record<string, Record<string, number>>): KlouvesOrders => ({ products: [{ id: 'sp', name: 'Σπανάκι' }, { id: 'ro', name: 'Ρόκα' }, { id: 'x', name: 'Άλλο' }], weeks: {}, skipped: 0, days: { '2026-11-16': day } });
describe('cardOrders', () => {
  it('adds halves exactly, both sources and unlinked products included', () => {
    expect(cardOrders(orders({ a: { sp: 8, ro: 2.5 }, 'own:a': { x: 1 }, b: { ro: 8 } }), map, '2026-11-16')).toEqual({ clients: 2, total: 19.5 });   // «a» typed on the phone and «a» from the import are ONE customer
  });
  it('escape attempt: no list, another day or only zero lines give nothing, never 0', () => {
    expect(cardOrders(undefined, map, '2026-11-16')).toBeUndefined();
    expect(cardOrders(orders({ a: { sp: 8 } }), map, '2026-11-17')).toBeUndefined();
    expect(cardOrders(orders({ a: { sp: 0 } }), map, '2026-11-16')).toBeUndefined();
  });
});
