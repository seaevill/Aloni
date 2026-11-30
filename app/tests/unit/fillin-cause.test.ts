import { describe, expect, it } from 'vitest';
import type { Row } from '../../src/db/schema';
import { fillInRecords } from '../../src/export/fillin';
import { fillInByCause } from '../../src/export/fillin-cause';

// tp-4: the same gaps grouped by what has to be typed. 4 products without a registration number, 6 sprayings, 2 fields (one without a ΟΣΔΕ code).
const F = 'f';
const prods = ['p1', 'p2', 'p3', 'p4'].map((id) => ({ id, farm_id: F, name: id.toUpperCase() })) as Row[];
const sprayOf = (n: number, product: string) => ({ id: `s${n}`, farm_id: F, job_id: `j${n}`, product_id: product, applicator_id: 'w1', sprayed_at: `2026-11-${10 + n}T08:00:00Z`, started_at: `2026-11-${10 + n}T07:00:00Z`, bbch: '14', dose_str: '0.025', dose_unit: 'ml/str' }) as Row;
const base = {
  sprays: [sprayOf(1, 'p1'), sprayOf(2, 'p1'), sprayOf(3, 'p2'), sprayOf(4, 'p3'), sprayOf(5, 'p4'), sprayOf(6, 'p4')],
  links: [1, 2, 3, 4, 5, 6].map((n) => ({ id: `l${n}`, farm_id: F, job_id: `j${n}`, planting_id: n <= 3 ? 'pl1' : 'pl2', area_str_treated: '0.25' })) as Row[],
  plantings: [{ id: 'pl1', farm_id: F, parcel_id: 'pa1', crop_id: 'c1' }, { id: 'pl2', farm_id: F, parcel_id: 'pa2', crop_id: 'c1' }] as Row[],
  parcels: [{ id: 'pa1', farm_id: F, name: 'A', opekepe_code: '001' }, { id: 'pa2', farm_id: F, name: 'B' }] as Row[],
  crops: [{ id: 'c1', farm_id: F, slug: 'spinach' }] as Row[], products: prods, workers: [{ id: 'w1', farm_id: F, name: 'G' }] as Row[],
};

describe('fill-in by cause (register, tp-4)', () => {
  it('4 products without a number cover 6 records; the field without a code covers the 3 records on it', () => {
    const g = fillInByCause(base);
    expect(g.auth.map((x) => [x.id, x.sprayIds.length])).toEqual([['p1', 2], ['p2', 1], ['p3', 1], ['p4', 2]]);
    expect(g.auth.flatMap((x) => x.sprayIds).sort()).toEqual(['s1', 's2', 's3', 's4', 's5', 's6']);
    expect(g.iacs.map((x) => [x.id, x.sprayIds.sort()])).toEqual([['pa2', ['s4', 's5', 's6']]]);
  });

  it('once the 4 products have a number every linked record leaves the list; a blank number does not count (escape attempt)', () => {
    const blank = { ...base, products: prods.map((p) => ({ ...p, reg_no: '   ' })) as Row[] };
    expect(fillInByCause(blank).auth).toHaveLength(4);                                    // spaces only = still missing
    const fixed = { ...base, products: prods.map((p, i) => ({ ...p, reg_no: `10${i}/45` })) as Row[] };
    expect(fillInByCause(fixed).auth).toEqual([]);
    expect(fillInRecords(fixed).flatMap((r) => r.items).some((i) => i.code === 'missing_authorisation_number')).toBe(false);
    const both = { ...fixed, parcels: [base.parcels[0]!, { ...base.parcels[1]!, opekepe_code: '002' }] as Row[] };
    expect(fillInRecords(both)).toEqual([]);                                             // nothing left, and nothing was filled in by the grouping
  });

  it('grouping never hides a record: every record in fillInRecords with such a gap is in a group; inputs untouched', () => {
    const before = JSON.stringify(base);
    const g = fillInByCause(base);
    expect(JSON.stringify(base)).toBe(before);
    const inGroups = new Set([...g.auth, ...g.iacs].flatMap((x) => x.sprayIds));
    for (const r of fillInRecords(base)) expect(inGroups.has(r.sprayId)).toBe(true);
  });
});
