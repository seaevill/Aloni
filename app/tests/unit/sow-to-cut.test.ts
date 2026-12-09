import { describe, expect, it } from 'vitest';
import { sowToCut, type SowToCutData } from '../../src/summary/sow-to-cut';

// ar-3a: days from sowing to the FIRST cut, per crop x Athens sowing month, from the farm's own records only.
const F = 'farm-a'; const OTHER = 'farm-b';
const pl = (id: string, crop: string, sown: string | undefined, extra: Record<string, unknown> = {}) => ({ id, farm_id: F, crop_id: crop, ...(sown === undefined ? {} : { sown_on: sown }), status: 'growing', ...extra });
const hv = (id: string, p: string, at: string, extra: Record<string, unknown> = {}) => ({ id, farm_id: F, planting_id: p, harvested_at: at, crates_str: '3', ...extra });
const data = (o: Partial<SowToCutData>): SowToCutData => ({ farmId: F, plantings: [], harvests: [], jobs: [], ...o });
const cell = (r: ReturnType<typeof sowToCut>, crop: string, month: number) => r.cells.find((c) => c.cropId === crop && c.month === month);

describe('sow to first cut', () => {
  it('gives min, max and n per crop x sowing month; the first cut of each planting is its EARLIEST harvest', () => {
    const r = sowToCut(data({
      plantings: [pl('p1', 'c1', '2026-03-01'), pl('p2', 'c1', '2026-03-10'), pl('p3', 'c1', '2025-03-20')],
      harvests: [hv('a', 'p1', '2026-04-20T08:00:00.000Z'), hv('b', 'p1', '2026-04-10T08:00:00.000Z'), hv('c', 'p1', '2026-05-30T08:00:00.000Z'),   // p1 first cut 10 Apr = 40 days
        hv('d', 'p2', '2026-04-29T08:00:00.000Z'), hv('e', 'p3', '2025-05-05T08:00:00.000Z')],                                                       // p2 = 50, p3 = 46
    }));
    expect(cell(r, 'c1', 3)).toEqual({ cropId: 'c1', month: 3, kind: 'ok', min: 40, max: 50, n: 3, notCut: 0 });
    expect(r.skipped).toBe(0); expect(r.notCut).toBe(0);
  });
  it('Athens day boundary: 21:30 UTC in summer (UTC+3) and 22:30 UTC in winter (UTC+2) are already the next Athens day', () => {
    const r = sowToCut(data({
      plantings: [pl('p1', 'c1', '2026-07-01'), pl('p2', 'c1', '2026-07-01'), pl('p3', 'c2', '2026-01-01'), pl('p4', 'c2', '2026-01-01')],
      harvests: [hv('a', 'p1', '2026-07-30T21:30:00.000Z'),   // 31 Jul 00:30 in Athens = 30 days
        hv('b', 'p2', '2026-07-30T20:30:00.000Z'),            // 30 Jul 23:30 in Athens = 29 days
        hv('c', 'p3', '2026-01-30T22:30:00.000Z'),            // 31 Jan 00:30 = 30 days
        hv('d', 'p4', '2026-01-30T21:30:00.000Z')],           // 30 Jan 23:30 = 29 days
    }));
    expect(cell(r, 'c1', 7)).toMatchObject({ min: 29, max: 30 }); expect(cell(r, 'c2', 1)).toMatchObject({ min: 29, max: 30 });
  });
  it('an instant sown_on is put on its Athens day, and the Athens month decides the sowing month', () => {
    const r = sowToCut(data({ plantings: [pl('p1', 'c1', '2026-02-28T22:30:00.000Z'), pl('p2', 'c1', '2026-03-05')], harvests: [hv('a', 'p1', '2026-04-01T08:00:00.000Z'), hv('b', 'p2', '2026-04-04T08:00:00.000Z')] }));
    expect(cell(r, 'c1', 2)).toBeUndefined();            // 00:30 on 1 March in Athens: March, not February
    expect(cell(r, 'c1', 3)).toMatchObject({ kind: 'ok', n: 2, min: 30, max: 31 });
  });
  it('month boundary: sown on the 31st and on the 1st land in different months', () => {
    const r = sowToCut(data({ plantings: [pl('p1', 'c1', '2026-03-31'), pl('p2', 'c1', '2026-04-01'), pl('p3', 'c1', '2026-04-02')], harvests: [hv('a', 'p1', '2026-05-10T08:00:00.000Z'), hv('b', 'p2', '2026-05-10T08:00:00.000Z'), hv('c', 'p3', '2026-05-12T08:00:00.000Z')] }));
    expect(cell(r, 'c1', 3)).toMatchObject({ kind: 'few', n: 1 }); expect(cell(r, 'c1', 4)).toMatchObject({ kind: 'ok', n: 2, min: 39, max: 40 });
  });
  it('fewer than 2 plantings = few: no min and no max are given, and nothing is invented', () => {
    const r = sowToCut(data({ plantings: [pl('p1', 'c1', '2026-03-01')], harvests: [hv('a', 'p1', '2026-04-10T08:00:00.000Z')] }));
    const c = cell(r, 'c1', 3);
    expect(c).toEqual({ cropId: 'c1', month: 3, kind: 'few', n: 1, notCut: 0 }); expect(c).not.toHaveProperty('min'); expect(c).not.toHaveProperty('max');
  });
  it('deleted harvests, harvests of a cancelled or deleted job and a deleted planting do not count; a correction replaces the harvest it amends', () => {
    const r = sowToCut(data({
      plantings: [pl('p1', 'c1', '2026-03-01'), pl('p2', 'c1', '2026-03-01'), pl('p3', 'c1', '2026-03-01'), pl('p4', 'c1', '2026-03-01', { deleted_at: '2026-04-01T00:00:00Z' })],
      jobs: [{ id: 'j1', farm_id: F, status: 'cancelled' }, { id: 'j2', farm_id: F, deleted_at: '2026-04-01T00:00:00Z' }, { id: 'j3', farm_id: F, status: 'done' }],
      harvests: [hv('a', 'p1', '2026-03-05T08:00:00.000Z', { deleted_at: '2026-03-06T00:00:00Z' }), hv('b', 'p1', '2026-04-10T08:00:00.000Z'),              // p1: deleted early cut ignored -> 40
        hv('c', 'p2', '2026-03-05T08:00:00.000Z', { job_id: 'j1' }), hv('d', 'p2', '2026-03-06T08:00:00.000Z', { job_id: 'j2' }), hv('e', 'p2', '2026-04-20T08:00:00.000Z', { job_id: 'j3' }),   // p2 -> 50
        hv('f', 'p3', '2026-03-10T08:00:00.000Z'), hv('g', 'p3', '2026-03-31T08:00:00.000Z', { amends_id: 'f' }),                                         // p3: f amended by g -> 30
        hv('h', 'p4', '2026-04-10T08:00:00.000Z')],
    }));
    expect(cell(r, 'c1', 3)).toMatchObject({ kind: 'ok', n: 3, min: 30, max: 50 });
  });
  it('a planting with no usable cut is counted apart as «not cut yet», never as 0 days and never in min/max', () => {
    const r = sowToCut(data({ plantings: [pl('p1', 'c1', '2026-03-01'), pl('p2', 'c1', '2026-03-02'), pl('p3', 'c1', '2026-03-03')], harvests: [hv('a', 'p1', '2026-04-10T08:00:00.000Z'), hv('b', 'p2', '2026-03-05T08:00:00.000Z', { deleted_at: 'x' })] }));
    expect(cell(r, 'c1', 3)).toEqual({ cropId: 'c1', month: 3, kind: 'few', n: 1, notCut: 2 }); expect(r.notCut).toBe(2);
  });
  it('an unreadable time is never dropped silently: an unreadable sowing day, an unreadable harvest time, or a cut before the sowing is counted in skipped', () => {
    const r = sowToCut(data({
      plantings: [pl('p1', 'c1', 'soon'), pl('p2', 'c1', '2026-03-01'), pl('p3', 'c1', '2026-03-01'), pl('p4', 'c1', undefined), pl('p5', 'c1', undefined, { status: 'planned' }), pl('p6', 'c1', '2026-03-01'), pl('p7', 'c1', '2026-03-01')],
      harvests: [hv('a', 'p2', 'garbage'), hv('b', 'p2', '2026-04-10T08:00:00.000Z'), hv('c', 'p3', '2026-02-01T08:00:00.000Z'), hv('d', 'p6', '2026-04-10T08:00:00.000Z'), hv('e', 'p7', '2026-04-20T08:00:00.000Z')],
    }));
    expect(r.skipped).toBe(4);   // p1 (bad sown_on), p2 (a harvest time cannot be read, so its earliest cut is unknown), p3 (cut before sowing), p4 (sown but no sowing day); p5 is only planned
    expect(cell(r, 'c1', 3)).toMatchObject({ kind: 'ok', n: 2, min: 40, max: 50 });
  });
  it('Demo leak: another farm\'s rows never enter, even when they point at this farm\'s ids (and the reverse)', () => {
    const r = sowToCut(data({
      plantings: [pl('p1', 'c1', '2026-03-01'), pl('p2', 'c1', '2026-03-01'), { ...pl('x1', 'c1', '2026-03-01'), farm_id: OTHER }, { ...pl('x2', 'c1', '2026-03-01'), farm_id: OTHER }],
      harvests: [hv('a', 'p1', '2026-04-10T08:00:00.000Z'), { ...hv('b', 'p1', '2026-03-02T08:00:00.000Z'), farm_id: OTHER },   // the other farm's early cut points at OUR planting
        hv('c', 'x1', '2026-03-03T08:00:00.000Z'), { ...hv('d', 'x1', '2026-04-01T08:00:00.000Z'), farm_id: OTHER }, { ...hv('e', 'p2', '2026-04-11T08:00:00.000Z'), farm_id: OTHER }],   // ours pointing at THEIR planting; theirs at ours
      jobs: [{ id: 'j9', farm_id: OTHER, status: 'cancelled' }],
    }));
    expect(cell(r, 'c1', 3)).toEqual({ cropId: 'c1', month: 3, kind: 'few', n: 1, notCut: 1 });
    expect(r.cells).toHaveLength(1); expect(r.skipped).toBe(0);
  });
  it('a planting without a crop is not guessed into a crop', () => {
    const r = sowToCut(data({ plantings: [pl('p1', '', '2026-03-01')], harvests: [hv('a', 'p1', '2026-04-10T08:00:00.000Z')] }));
    expect(r.cells).toHaveLength(0); expect(r.skipped).toBe(1);
  });
});
