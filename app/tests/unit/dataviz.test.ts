import { describe, expect, it } from 'vitest';
import { barSlots, weekDelta, weekScale } from '../../src/ui/ds/dataviz';

describe('StatTile bars (dv-16: seven slots, null is a gap, never zero)', () => {
  it('one slot per value; a missing value has NO bar, a logged 0 has a short stub: 0 and null look different', () => {
    const slots = barSlots([3, null, 0, 6, 2, null, 1], 120, 32);
    expect(slots).toHaveLength(7);
    expect(slots[1]).toBeUndefined();
    expect(slots[5]).toBeUndefined();
    expect(slots[2]).toBeDefined();
    expect(slots[2]!.h).toBeGreaterThan(0);
    expect(slots[2]!.h).toBeLessThan(slots[4]!.h);
  });
  it('all values missing: nothing is drawn; a flat series has equal bars; the tallest bar fills the box', () => {
    expect(barSlots([null, null, null, null, null, null, null], 120, 32).every((x) => x === undefined)).toBe(true);
    const flat = barSlots([2, 2, 2, 2, 2, 2, 2], 120, 32);
    expect(new Set(flat.map((x) => x!.h)).size).toBe(1);
    expect(Math.max(...barSlots([1, 9, 4, 7, 2, 3, 5], 120, 32).map((x) => x!.h))).toBe(32);
  });
  it('bars stay inside the box and x grows with the position', () => {
    const slots = barSlots([1, 9, 4, 7, 2, 3, 5], 120, 32).map((x) => x!);
    for (const b of slots) { expect(b.x).toBeGreaterThanOrEqual(0); expect(b.x + b.w).toBeLessThanOrEqual(120); expect(b.y + b.h).toBeLessThanOrEqual(32); }
    expect(slots.map((b) => b.x)).toEqual([...slots.map((b) => b.x)].sort((a, b) => a - b));
  });
});

describe('WeekBars arithmetic (held and unknown supply are never added to the total)', () => {
  it('short / extra / even only when BOTH orders and eligible supply are known', () => {
    expect(weekDelta(100, 80)).toEqual({ kind: 'short', n: 20 });
    expect(weekDelta(60, 80)).toEqual({ kind: 'extra', n: 20 });
    expect(weekDelta(80, 80)).toEqual({ kind: 'even', n: 0 });
    expect(weekDelta(null, 80)).toBeUndefined();
    expect(weekDelta(100, null)).toBeUndefined();
  });
  it('the scale is the largest KNOWN number of the weeks (orders, eligible, unknown shown separately); no data = no scale', () => {
    expect(weekScale([{ orders: 10, eligible: 30, unknown: 5 }, { orders: null, eligible: null, unknown: 50 }])).toBe(50);
    expect(weekScale([{ orders: null, eligible: null, unknown: null }])).toBeUndefined();
  });
});
