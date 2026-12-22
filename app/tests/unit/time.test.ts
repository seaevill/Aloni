import { afterEach, describe, expect, it } from 'vitest';
import { athensDayOfInstant, athensInstant, athensLocalNow, START_CHIPS, startBefore } from '../../src/spray/time';

// Spray and harvest times are read as EUROPE/ATHENS wall-clock time, whatever the phone's own time zone (Bora's workers may carry a phone set to Istanbul).
const ZONE = process.env.TZ;
afterEach(() => { if (ZONE === undefined) delete process.env.TZ; else process.env.TZ = ZONE; });

describe.each(['UTC', 'Europe/Istanbul', 'America/New_York', 'Europe/Athens'])('phone time zone %s', (zone) => {
  it('winter and summer wall-clock times become the same UTC second', () => {
    process.env.TZ = zone;
    expect(athensInstant('2026-11-20T10:00')).toBe('2026-11-20T08:00:00Z'); // EET, +02:00
    expect(athensInstant('2026-07-01T10:00')).toBe('2026-07-01T07:00:00Z'); // EEST, +03:00
  });
  it('the clock change in spring: a time that does not exist is refused, the ones around it are exact', () => {
    process.env.TZ = zone;
    expect(athensInstant('2026-03-29T02:59')).toBe('2026-03-29T00:59:00Z');
    expect(athensInstant('2026-03-29T03:00')).toBeUndefined();
    expect(athensInstant('2026-03-29T03:30')).toBeUndefined();
    expect(athensInstant('2026-03-29T04:00')).toBe('2026-03-29T01:00:00Z');
  });
  it('the clock change in autumn: an ambiguous hour takes the LATER instant (a later end can only lengthen a waiting period)', () => {
    process.env.TZ = zone;
    expect(athensInstant('2026-10-25T02:59')).toBe('2026-10-24T23:59:00Z');
    expect(athensInstant('2026-10-25T03:30')).toBe('2026-10-25T01:30:00Z'); // not 00:30Z
    expect(athensInstant('2026-10-25T04:00')).toBe('2026-10-25T02:00:00Z');
  });
  it('the form starts at the Athens clock, not the phone clock', () => {
    process.env.TZ = zone;
    expect(athensLocalNow(new Date('2026-11-20T08:00:00Z'))).toBe('2026-11-20T10:00');
    expect(athensLocalNow(new Date('2026-07-01T07:00:00Z'))).toBe('2026-07-01T10:00');
    expect(athensLocalNow(new Date('2026-12-31T22:30:00Z'))).toBe('2027-01-01T00:30'); // across midnight and the new year
  });
  it('unreadable text is never a time', () => {
    process.env.TZ = zone;
    for (const bad of ['', 'Invalid Date', 'NaN', '2026-02-31T10:00', '2026-11-20T25:00', '2026-11-20', '2026-11-20T10:00:00', '20/11/2026 10:00']) expect(athensInstant(bad), bad).toBeUndefined();
    expect(athensLocalNow(new Date('Invalid Date'))).toBeUndefined();
  });
});

describe('start chips', () => {
  it('count back from the end time on the Athens clock, across midnight and the summer-time change', () => {
    expect(startBefore('2026-11-20T10:00', 30)).toBe('2026-11-20T09:30');
    expect(startBefore('2026-11-20T10:00', 180)).toBe('2026-11-20T07:00');
    expect(startBefore('2026-11-20T01:00', 120)).toBe('2026-11-19T23:00');
    expect(startBefore('2026-03-29T05:00', 120)).toBe('2026-03-29T02:00'); // 05:00 EEST = 02:00Z, two hours earlier is 00:00Z = 02:00 EET
  });
  it('every chip is a fixed, named amount (30, 60, 120, 180 minutes)', () => {
    expect(START_CHIPS.map((c) => c.minutes)).toEqual([30, 60, 120, 180]);
  });
  it('escape attempts: no end time, a non-existent or malformed end time gives no start (nothing is invented)', () => {
    expect(startBefore('', 60)).toBeUndefined();
    expect(startBefore('2026-03-29T03:30', 60)).toBeUndefined(); // the hour skipped in spring
    expect(startBefore('yesterday', 60)).toBeUndefined();
    expect(startBefore('2026-02-31T10:00', 60)).toBeUndefined();
  });
});

// A waiting period that ends between 00:00 and 03:00 Athens time ends on the NEXT calendar day in Athens, but the UTC date is still the day before.
describe.each(['UTC', 'Europe/Istanbul', 'America/New_York', 'Europe/Athens'])('athensDayOfInstant, phone time zone %s', (zone) => {
  it('winter: an end at 00:30 Athens (22:30Z the day before) is the Athens day, not the UTC day', () => {
    process.env.TZ = zone;
    expect(athensDayOfInstant('2026-12-03T22:30:00Z')).toBe('2026-12-04');
    expect(athensDayOfInstant('2026-12-03T21:59:59Z')).toBe('2026-12-03');
    expect(athensDayOfInstant('2026-12-03T22:00:00Z')).toBe('2026-12-04');
  });
  it('summer: the boundary moves to 21:00Z', () => {
    process.env.TZ = zone;
    expect(athensDayOfInstant('2026-07-01T21:30:00Z')).toBe('2026-07-02');
    expect(athensDayOfInstant('2026-07-01T20:59:59Z')).toBe('2026-07-01');
  });
  it('an unusable value gives an empty day, never a made-up one', () => {
    process.env.TZ = zone;
    expect(athensDayOfInstant('')).toBe('');
    expect(athensDayOfInstant('not a date')).toBe('');
    expect(athensDayOfInstant(undefined)).toBe('');
  });
});

// The four screens that print a waiting end must not go back to cutting the stored UTC text («at.slice(0, 10)» is the UTC day, a day early after 22:00Z).
describe('screens print the Athens day of a stored moment', () => {
  it.each(['Today.tsx', 'TodaySheets.tsx', 'WaitSheet.tsx', 'EditTrail.tsx'])('%s does not cut the UTC date text', async (file) => {
    const { readFileSync } = await import('node:fs');
    const src = readFileSync(new URL(`../../src/ui/${file}`, import.meta.url), 'utf8');
    expect(src).not.toMatch(/formatDate\([^)]*\.slice\(0, 10\)\)/);
    expect(src).toMatch(/athensDayOfInstant|formatDate\(dayOf\(/);   // dayOf (summary/today) is the Athens day too; since rk-1 (4b-3) the sheets' wait date is drawn by CutRow in Today.tsx
  });
});
