import { describe, expect, it } from 'vitest';
import { DEMO_HOURS, compass } from '../../src/weather/hourly-demo';

describe('Demo hourly weather (fictional)', () => {
  it('maps degrees to eight compass points and wraps around north', () => {
    expect([0, 22, 23, 45, 90, 135, 180, 225, 270, 315, 337, 338, 359, 360, 405].map(compass)).toEqual(['n', 'n', 'ne', 'ne', 'e', 'se', 's', 'sw', 'w', 'nw', 'nw', 'n', 'n', 'n', 'ne']);
  });
  it('has the six hours in order; a missing field stays undefined (never 0)', () => {
    expect(DEMO_HOURS.map((h) => h.h)).toEqual([6, 9, 12, 15, 18, 21]);
    const last = DEMO_HOURS[5]!;
    expect(last.gust).toBeUndefined();
    expect(last.pop).toBeUndefined();
    expect(last.mm).toBeUndefined();
    for (const h of DEMO_HOURS) for (const v of [h.wind, h.dir, h.gust, h.rh, h.pop, h.mm]) if (v !== undefined) expect(Number.isFinite(v)).toBe(true);
  });
  it('every chance and humidity is a percentage and a gust is never below the wind', () => {
    for (const h of DEMO_HOURS) {
      for (const p of [h.rh, h.pop]) if (p !== undefined) { expect(p).toBeGreaterThanOrEqual(0); expect(p).toBeLessThanOrEqual(100); }
      if (h.gust !== undefined && h.wind !== undefined) expect(h.gust).toBeGreaterThanOrEqual(h.wind);
    }
  });
});
