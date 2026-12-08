import { describe, expect, it } from 'vitest';
import { cutListToday, freeCount } from '../../src/orders/cutlist';
import type { CutLine } from '../../src/summary/cutlist';

// ar-1a (product research §7 F1): «Κοπή σήμερα». Per crop: ordered today − cut today = crates still to cut, from the orders and the harvest records only. Free plantings are listed; a planting in a waiting period or
// with an unknown one is listed APART and is never counted as free (QA P0-2). No total across crops exists (council, hata-67).
const SLUG: Record<string, string> = { c1: 'spinach', c2: 'rocket' };
const slugOf = (cropId: string): string => SLUG[cropId] ?? '';
const line = (id: string, cropId: string, state: CutLine['state'], over: Partial<CutLine> = {}): CutLine => ({ id, parcelId: `f-${id}`, parcel: `Field ${id}`, crop: cropId, cropId, state, at: '', source: 'label', late: false, sprayed: state !== 'free', ...over });
const REI = { parcelId: 'f', parcel: 'F', state: 'running' as const, until: '2026-12-08T20:00:00Z' };

describe('ar-1a: crates still to cut', () => {
  it('12 ordered, 7 cut today → 5 to cut', () => {
    const [r] = cutListToday({ spinach: 12 }, { spinach: 7 }, [], slugOf);
    expect(r).toMatchObject({ slug: 'spinach', ordered: 12, cutToday: 7, toCut: 5 });
  });
  it('half crates are kept (1½ − 0 = 1½) and more cut than ordered is 0 to cut, never negative', () => {
    expect(cutListToday({ spinach: 1.5 }, {}, [], slugOf)[0]?.toCut).toBe(1.5);
    expect(cutListToday({ spinach: 4 }, { spinach: 9 }, [], slugOf)[0]?.toCut).toBe(0);
  });
  it('only ordered crops are listed (a crop cut today without an order is not a row); rows are in slug order', () => {
    const rows = cutListToday({ rocket: 2, spinach: 3, dill: 0 }, { carrot: 5 }, [], slugOf);
    expect(rows.map((r) => r.slug)).toEqual(['rocket', 'spinach']);
  });
  it('a row has no field that sums crops: the keys are fixed', () => {
    const [r] = cutListToday({ spinach: 3 }, {}, [], slugOf);
    expect(Object.keys(r!).sort()).toEqual(['cutToday', 'free', 'ordered', 'slug', 'toCut', 'unknown', 'unreadable', 'waiting']);
  });
});

describe('ar-1a escape tests: held and unknown plantings never become «free»', () => {
  const lines = [
    line('p1', 'c1', 'free'),
    line('p2', 'c1', 'from', { at: '2026-12-10T06:00:00Z' }),
    line('p3', 'c1', 'unknown'),
    line('p4', 'c1', 'free', { rei: REI }),
    line('p5', 'c2', 'from', { at: '2026-12-10T06:00:00Z' }),
    line('p6', 'c2', 'unknown'),
  ];
  const rows = cutListToday({ spinach: 10, rocket: 4 }, {}, lines, slugOf);
  const by = (slug: string) => rows.find((r) => r.slug === slug)!;
  it('spinach: one free; the waiting one, the unknown one and the free-but-re-entry one are listed apart', () => {
    expect(by('spinach').free.map((l) => l.id)).toEqual(['p1']);
    expect(by('spinach').waiting.map((l) => l.id)).toEqual(['p2', 'p4']);
    expect(by('spinach').unknown.map((l) => l.id)).toEqual(['p3']);
  });
  it('rocket: nothing is free, so the free list is EMPTY (the held and unknown ones never fill it)', () => {
    expect(by('rocket').free).toEqual([]);
    expect(by('rocket').waiting.map((l) => l.id)).toEqual(['p5']);
    expect(by('rocket').unknown.map((l) => l.id)).toEqual(['p6']);
  });
  it('the cuttable count is the free list only', () => {
    expect(freeCount(by('spinach'))).toBe(1);
    expect(freeCount(by('rocket'))).toBe(0);
  });
  it('a planting of a crop that is not ordered does not appear anywhere', () => {
    const r = cutListToday({ spinach: 1 }, {}, [line('x', 'c2', 'free')], slugOf);
    expect(r).toHaveLength(1);
    expect(r[0]!.free).toEqual([]);
  });
  it('a table that could not be read: nothing is free, nothing is listed, the row says «unreadable» (never «none growing»)', () => {
    const [r] = cutListToday({ spinach: 10 }, {}, lines, slugOf, true);
    expect(r).toMatchObject({ unreadable: true, free: [], waiting: [], unknown: [], toCut: 10 });
    expect(freeCount(r!)).toBeUndefined();
  });
});
