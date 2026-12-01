import { describe, expect, it } from 'vitest';
import type { Row, WeatherRow } from '../../src/db/schema';
import { buildLabelUse, withSignOff, type Field } from '../../src/labels/label-use';
import { jobDetail, jobHub } from '../../src/summary/jobs';
import { earliestCutIfSprayedAt, jobWeather, skipLabelKey } from '../../src/summary/job-facts';

// ar-20: the facts behind «Εργασίες → one job». Nothing here decides: a missing or unsigned value is UNKNOWN, never a default.
const now = '2026-12-01T09:00:00.000Z'; const at = '2026-12-01T09:00:00Z';   // the spraying time the rules read: whole seconds
const f = (text: string): Field => ({ notOnLabel: false, text });
const label = (id: string, crop: string, phi: string, signed: boolean, over: Partial<Row> = {}): Row => {
  const r = buildLabelUse({ productId: 'p1', cropId: crop, target: '', source: '', kind: 'single', unit: 'ml/str', doseMin: f('0,025'), doseMax: f(''), phi: f(phi), rei: f('24'), maxApps: f('3') }, 'farm', now, id);
  if (!r.ok) throw new Error('setup');
  const row = signed ? withSignOff(r.row, 'Agronomist', '2026-11-20', now) : r.row;
  return { ...row!, ...over };
};

describe('earliestCutIfSprayedAt: «if sprayed now, cut from» only from a SIGNED label', () => {
  it('a signed label gives exactly spraying time + PHI days', () => {
    expect(earliestCutIfSprayedAt('p1', ['c1'], [label('l1', 'c1', '7', true)], at)).toBe('2026-12-08T09:00:00Z');
  });
  it('escape: an unsigned label with a PHI value is still UNKNOWN (no default, no shortcut)', () => {
    expect(earliestCutIfSprayedAt('p1', ['c1'], [label('l1', 'c1', '7', false)], at)).toBeUndefined();
  });
  it('escape: a label whose PHI is missing, or no label for this product and crop, is UNKNOWN', () => {
    expect(earliestCutIfSprayedAt('p1', ['c1'], [label('l1', 'c1', '', false)], at)).toBeUndefined();
    expect(earliestCutIfSprayedAt('p1', ['c1'], [label('l1', 'c2', '7', true)], at)).toBeUndefined();
    expect(earliestCutIfSprayedAt('p1', ['c1'], [], at)).toBeUndefined();
    expect(earliestCutIfSprayedAt(undefined, ['c1'], [label('l1', 'c1', '7', true)], at)).toBeUndefined();
    expect(earliestCutIfSprayedAt('p1', [], [label('l1', 'c1', '7', true)], at)).toBeUndefined();
  });
  it('escape: a signed label whose values were edited afterwards (signature no longer matches) is UNKNOWN', () => {
    const signed = label('l1', 'c1', '7', true);
    expect(earliestCutIfSprayedAt('p1', ['c1'], [{ ...signed, phi_days: '1' }], at)).toBeUndefined();
  });
  it('two crops: the LATER end counts, and one unsigned crop makes the whole answer unknown; a removed label is ignored', () => {
    const a = label('l1', 'c1', '7', true); const b = label('l2', 'c2', '14', true);
    expect(earliestCutIfSprayedAt('p1', ['c1', 'c2'], [a, b], at)).toBe('2026-12-15T09:00:00Z');
    expect(earliestCutIfSprayedAt('p1', ['c1', 'c2'], [a, label('l3', 'c2', '14', false)], at)).toBeUndefined();
    expect(earliestCutIfSprayedAt('p1', ['c1'], [a, label('l4', 'c1', '1', false, { deleted_at: now })], at)).toBe('2026-12-08T09:00:00Z');
  });
});

const wrow = (parcel: string, days: unknown[]): WeatherRow => ({ id: `w-${parcel}`, farm_id: 'farm', parcel_id: parcel, days });
describe('jobWeather: the stored weather of the planned day next to today, never filled in', () => {
  const rows = [wrow('pa', [{ date: '2026-11-28', wind_kmh: 12, gust_kmh: 30, rain_mm: 0 }, { date: '2026-12-01', wind_kmh: 6, gust_kmh: 14, rain_mm: 2.5 }])];
  it('reads both days for the parcel', () => {
    const [x] = jobWeather(['pa'], '2026-11-28', '2026-12-01', rows);
    expect([x!.planned?.wind, x!.planned?.gust, x!.planned?.rain, x!.today?.wind, x!.today?.rain]).toEqual([12, 30, 0, 6, 2.5]);
  });
  it('a planned day that is not stored is undefined: no neighbouring day, no today, no other parcel stands in', () => {
    const [x] = jobWeather(['pa'], '2026-11-27', '2026-12-01', rows);
    expect(x!.planned).toBeUndefined();
    expect(x!.today).toBeDefined();
    expect(jobWeather(['pb'], '2026-11-28', '2026-12-01', rows)[0]).toEqual({ parcelId: 'pb', planned: undefined, today: undefined });
    expect(jobWeather(['pa'], undefined, '2026-12-01', rows)[0]!.planned).toBeUndefined();
  });
  it('one entry per distinct parcel; no parcel, no entry', () => {
    expect(jobWeather(['pa', 'pa'], '2026-11-28', '2026-12-01', rows)).toHaveLength(1);
    expect(jobWeather([], '2026-11-28', '2026-12-01', rows)).toEqual([]);
  });
});

describe('the reason a worker gave', () => {
  it('only the four known reasons have a text; anything else is «no reason written»', () => {
    for (const r of ['rain', 'wind', 'no_product', 'other']) expect(skipLabelKey(r), r).toBe(`worker.skip.${r}`);
    for (const r of ['', 'hail', undefined]) expect(skipLabelKey(r), String(r)).toBeUndefined();
  });
  it('jobDetail carries the stored dose, note and reason exactly as written (strings, never rounded)', () => {
    const j: Row = { id: 'j1', farm_id: 'farm', kind: 'spray', status: 'skipped', planned_for: '2026-11-28', product_id: 'p1', dose_str: '0.025', dose_unit: 'ml/str', notes: 'Βράδυ', skip_reason: 'rain' };
    const d = jobDetail('j1', { jobs: [j], links: [], plantings: [], sprays: [], harvests: [] }, '2026-12-01');
    expect([d?.doseStr, d?.doseUnit, d?.note, d?.skipReason, d?.late]).toEqual(['0.025', 'ml/str', 'Βράδυ', 'rain', false]);
    const open = jobDetail('j2', { jobs: [{ id: 'j2', farm_id: 'farm', kind: 'spray', status: 'planned', planned_for: '2026-11-28' }], links: [], plantings: [], sprays: [], harvests: [] }, '2026-12-01');
    expect([open?.doseStr, open?.note, open?.skipReason, open?.late]).toEqual([undefined, undefined, undefined, true]);
  });
});

describe('jobHub: jobs the worker closed with «Δεν έγινε» today stay reachable', () => {
  it('lists skipped jobs of the Athens day and leaves every count unchanged', () => {
    const j = (id: string, over: Record<string, unknown>): Row => ({ id, farm_id: 'f', kind: 'spray', status: 'planned', ...over });
    const h = jobHub([j('s1', { status: 'skipped', skip_reason: 'rain', planned_for: '2026-11-28', updated_at: '2026-12-01T08:00:00Z' }), j('s0', { status: 'skipped', skip_reason: 'wind', updated_at: '2026-11-30T08:00:00Z' }), j('o', { planned_for: '2026-11-28' })], '2026-12-01');
    expect(h.skippedToday.map((x) => x.id)).toEqual(['s1']);
    expect(h.counts).toEqual({ overdue: 1, today: 0, upcoming: 0, doneToday: 0 });
  });
});
