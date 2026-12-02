import { describe, expect, it } from 'vitest';
import { athensDayOf, cutTodayBySlug, nextDay, tomorrowBoard } from '../../src/orders/tomorrow';
import type { KlouvesOrders } from '../../src/orders/klouves';
import type { Row } from '../../src/db/schema';

const orders = (days: KlouvesOrders['days']): KlouvesOrders => ({ products: [{ id: 'p-sp', name: 'Σπανάκι' }, { id: 'p-ro', name: 'Ρόκα' }, { id: 'p-x', name: 'Άγνωστο' }], weeks: {}, skipped: 0, days });
const map = { 'p-sp': 'spinach', 'p-ro': 'rocket' };

describe('«Αύριο φεύγουν»: tomorrow\'s orders and what is cut today', () => {
  it('the day boundary is the Athens midnight, winter and summer', () => {
    expect(athensDayOf('2026-11-20T21:59:59Z')).toBe('2026-11-20');   // 23:59:59 in Athens (UTC+2)
    expect(athensDayOf('2026-11-20T22:00:00Z')).toBe('2026-11-21');   // 00:00 in Athens
    expect(athensDayOf('2026-07-20T20:59:59Z')).toBe('2026-07-20');   // 23:59:59 in Athens (UTC+3)
    expect(athensDayOf('2026-07-20T21:00:00Z')).toBe('2026-07-21');
    expect(athensDayOf('not a time')).toBeUndefined();
    expect(nextDay('2026-11-30')).toBe('2026-12-01'); expect(nextDay('2026-12-31')).toBe('2027-01-01'); expect(nextDay('2028-02-28')).toBe('2028-02-29');
  });
  it('sums the crates ordered for tomorrow per crop (all clients), exactly, in quarters', () => {
    const o = orders({ '2026-11-21': { c1: { 'p-sp': 4.5, 'p-ro': 2 }, c2: { 'p-sp': 3.25 } } });
    expect(tomorrowBoard(o, map, '2026-11-21').ordered).toEqual({ spinach: 7.75, rocket: 2 });
  });
  it('hata-67: the board holds ordered crates only; the gap / state it used to compute (ordered − cut today) is gone, the facts are put together in gap.ts', () => {
    const b = tomorrowBoard(orders({ '2026-11-21': { c1: { 'p-sp': 6 } } }), map, '2026-11-21');
    expect(Object.keys(b).sort()).toEqual(['date', 'hasOrders', 'ordered', 'unmapped']);
  });
  it('a product with no crop link is counted, never dropped; no import or no orders for the day gives an empty board', () => {
    const o = orders({ '2026-11-21': { c1: { 'p-x': 2, 'p-sp': 1 } } });
    expect(tomorrowBoard(o, map, '2026-11-21')).toMatchObject({ unmapped: 1, hasOrders: true, ordered: { spinach: 1 } });
    expect(tomorrowBoard(undefined, map, '2026-11-21')).toEqual({ date: '2026-11-21', ordered: {}, hasOrders: false, unmapped: 0 });
    expect(tomorrowBoard(orders({}), map, '2026-11-21').hasOrders).toBe(false);
  });
  it('counts only the crates cut on THIS Athens day', () => {
    const crops: Row[] = [{ id: 'c1', farm_id: 'f', slug: 'spinach' }];
    const plantings: Row[] = [{ id: 'p1', farm_id: 'f', crop_id: 'c1' }];
    const h = (at: string, n: string): Row => ({ id: at, farm_id: 'f', planting_id: 'p1', harvested_at: at, crates_str: n });
    const out = cutTodayBySlug('2026-11-21', [h('2026-11-20T21:59:00Z', '9'), h('2026-11-20T22:01:00Z', '4'), h('2026-11-21T08:00:00Z', '2'), h('2026-11-21T22:30:00Z', '7')], plantings, crops);
    expect(out).toEqual({ spinach: 6 });                                  // 4 + 2 (the 9 is yesterday in Athens, the 7 is already tomorrow)
  });
});
