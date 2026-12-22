import { describe, expect, it } from 'vitest';
import { cardOrders, unsureCrops } from '../../src/summary/cut-card';
import type { KlouvesOrders } from '../../src/orders/klouves';
import type { CutLine } from '../../src/summary/cutlist';

// rk-1 (4b-2): the numbers of the «Κοπή σήμερα» card. Today's orders only; a crop is «not sure» only when the data says wait / unknown / re-entry for EVERY planting of it.
const map = { sp: 'spinach', ro: 'rocket' };
const orders = (day: Record<string, Record<string, number>>): KlouvesOrders => ({ products: [{ id: 'sp', name: 'Σπανάκι' }, { id: 'ro', name: 'Ρόκα' }, { id: 'x', name: 'Άλλο' }], weeks: {}, skipped: 0, days: { '2026-11-16': day } });
const line = (cropId: string, state: CutLine['state'], extra: Partial<CutLine> = {}): CutLine => ({ id: `${cropId}-${state}`, parcelId: 'p', parcel: 'Ράχη', crop: cropId, cropId, state, at: '', source: 'label', late: false, sprayed: true, ...extra });
const slug = (id: string): string => (id.startsWith('ro') ? 'rocket' : 'spinach');

describe('cardOrders', () => {
  it('counts a customer once (phone line and import line) and adds halves exactly, unlinked products included', () => {
    expect(cardOrders(orders({ a: { sp: 8, ro: 2.5 }, 'own:a': { x: 1 }, b: { ro: 8 } }), map, '2026-11-16')).toMatchObject({ clients: 2, total: 19.5, ordered: { spinach: 8, rocket: 10.5 } });
  });
  it('escape attempt: no list, another day or only zero lines give nothing, never 0', () => {
    expect(cardOrders(undefined, map, '2026-11-16')).toBeUndefined();
    expect(cardOrders(orders({ a: { sp: 8 } }), map, '2026-11-17')).toBeUndefined();
    expect(cardOrders(orders({ a: { sp: 0 } }), map, '2026-11-16')).toBeUndefined();
  });
});

describe('unsureCrops', () => {
  const ordered = { rocket: 10.5, spinach: 4 };
  it('a crop with only unknown, waiting or re-entry plantings is listed with those lines', () => {
    const rei = { parcelId: 'p', parcel: 'Ράχη', state: 'unknown' as const, until: '' };
    const got = unsureCrops(ordered, [line('ro', 'unknown'), line('sp', 'free', { rei })], slug);
    expect(got.map((c) => [c.slug, c.qty, c.lines.length])).toEqual([['rocket', 10.5, 1], ['spinach', 4, 1]]);
  });
  it('escape attempt: one free planting, no planting at all, or a crop nobody ordered gives no sentence', () => {
    expect(unsureCrops(ordered, [line('ro', 'unknown'), line('ro2', 'free'), line('sp', 'free')], slug)).toEqual([]);
    expect(unsureCrops(ordered, [], slug)).toEqual([]);
    expect(unsureCrops({ spinach: 4 }, [line('ro', 'from')], slug)).toEqual([]);
  });
});
