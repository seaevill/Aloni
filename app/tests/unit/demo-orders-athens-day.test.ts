import { describe, expect, it } from 'vitest';
import { demoOrders } from '../../src/orders/store';

// lp-32 (Codex): the demo order list was spread from the UTC day of `Date.now()`, so between 00:00 and 02:00/03:00 Athens time it put the current
// week's orders into the previous week. Fixed instants only: no real clock.
const spinach = (weeks: Record<string, Record<string, number>> | undefined, monday: string): number | undefined => weeks?.[monday]?.['d-sp'];

describe('demoOrders week split follows the Athens day', () => {
  it('2026-11-15T22:30Z is Monday 16 Nov in Athens: Mon-Thu (4 days) in the current week, Fri-Sun (3 days) in the previous', () => {
    const { weeks } = demoOrders(Date.parse('2026-11-15T22:30:00Z')).orders;
    expect(spinach(weeks, '2026-11-16')).toBe(48);
    expect(spinach(weeks, '2026-11-09')).toBe(36);
  });
  it('the same split at the other side of midnight (2026-11-16T09:00Z) is unchanged', () => {
    const { weeks } = demoOrders(Date.parse('2026-11-16T09:00:00Z')).orders;
    expect(spinach(weeks, '2026-11-16')).toBe(48);
    expect(spinach(weeks, '2026-11-09')).toBe(36);
  });
  it('summer time (UTC+3): 2026-07-12T21:30Z is Monday 13 Jul in Athens', () => {
    const { weeks } = demoOrders(Date.parse('2026-07-12T21:30:00Z')).orders;
    expect(spinach(weeks, '2026-07-13')).toBe(48);
    expect(spinach(weeks, '2026-07-06')).toBe(36);
  });
  it('an unusable instant makes up no weeks and no days (and does not throw)', () => {
    const o = demoOrders(Number.NaN).orders;
    expect(o.weeks).toEqual({});
    expect(o.days).toEqual({});
  });
});
