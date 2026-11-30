import { describe, expect, it } from 'vitest';
import type { Row } from '../../src/db/schema';
import { fillInRecords, fillInSplit } from '../../src/export/fillin';
import { machineLines } from '../../src/export/machine';
import { buildCorrection } from '../../src/spray/spray';

const F = 'f';
const base = {
  sprays: [
    { id: 's1', farm_id: F, job_id: 'j1', product_id: 'pr1', applicator_id: 'w1', sprayed_at: '2026-11-20T08:00:00Z', dose_str: '0.025', dose_unit: 'ml/str' },
    { id: 's2', farm_id: F, job_id: 'j2', product_id: 'pr1', applicator_id: 'w1', sprayed_at: '2026-11-21T08:00:00Z', dose_str: '0.025', dose_unit: 'ml/str', started_at: '2026-11-21T07:00:00Z', bbch: '14' },
  ] as Row[],
  links: [
    { id: 'l1', farm_id: F, job_id: 'j1', planting_id: 'pl1', area_str_treated: '0.25' },
    { id: 'l2', farm_id: F, job_id: 'j1', planting_id: 'pl2', area_str_treated: '0.25' },
    { id: 'l3', farm_id: F, job_id: 'j2', planting_id: 'pl1', area_str_treated: '0.25' },
  ] as Row[],
  plantings: [{ id: 'pl1', farm_id: F, parcel_id: 'pa1', crop_id: 'c1' }, { id: 'pl2', farm_id: F, parcel_id: 'pa2', crop_id: 'c1' }] as Row[],
  parcels: [{ id: 'pa1', farm_id: F, name: 'A', opekepe_code: '001' }, { id: 'pa2', farm_id: F, name: 'B' }] as Row[],
  crops: [{ id: 'c1', farm_id: F, slug: 'spinach' }] as Row[], products: [{ id: 'pr1', farm_id: F, name: 'Kocide', reg_no: '123/45' }] as Row[], workers: [{ id: 'w1', farm_id: F, name: 'G' }] as Row[],
};

describe('fill-in records (register, ar-2a)', () => {
  it('lists each incomplete record once with what is missing and where the value is entered; a complete record is not listed', () => {
    const r = fillInRecords(base);
    expect(r.map((x) => x.sprayId)).toEqual(['s1']);                          // s2 has start, BBCH, code, number: complete
    const s1 = r[0]!;
    expect(s1.items.map((i) => [i.code, i.target])).toEqual([['missing_start_time', 'spray'], ['missing_iacs_parcel_id', 'parcel'], ['missing_bbch_stage', 'spray']]);
    expect(s1.items.find((i) => i.code === 'missing_iacs_parcel_id')?.parcelId).toBe('pa2');   // only the field without a code, not pa1
  });

  it('a missing authorisation number opens the product, a missing area or crop code has no editor (nothing to type here)', () => {
    const d = { ...base, products: [{ id: 'pr1', farm_id: F, name: 'Kocide' }] as Row[], links: [{ id: 'l3', farm_id: F, job_id: 'j2', planting_id: 'pl1' }] as Row[] };
    const s2 = fillInRecords(d).find((x) => x.sprayId === 's2')!;
    expect(s2.items.map((i) => [i.code, i.target, i.productId])).toEqual([['missing_treated_area', 'info', undefined], ['missing_authorisation_number', 'product-reg', 'pr1']]);
  });

  it('escape attempts: a blank (spaces only) number or stage still counts as missing, and listing never fills a value in', () => {
    const d = { ...base, products: [{ id: 'pr1', farm_id: F, name: 'Kocide', reg_no: '   ' }] as Row[], sprays: [{ ...base.sprays[1]!, bbch: '  ' }] as Row[], links: [base.links[2]!] };
    const codes = fillInRecords(d)[0]!.items.map((i) => i.code);
    expect(codes).toContain('missing_authorisation_number'); expect(codes).toContain('missing_bbch_stage');
    const before = JSON.stringify(d); fillInRecords(d);
    expect(JSON.stringify(d)).toBe(before);                                    // inputs untouched
    expect(machineLines(d, { name: '', vatId: '' })[0]!.bbch_stage).toBe('  ');          // the stored text is exported as it is, never replaced
  });

  it('an amended record is judged as it now stands: its correction, not the replaced original', () => {
    const fixed = { ...base.sprays[0]!, id: 's1b', amends_id: 's1', started_at: '2026-11-20T07:00:00Z', bbch: '12' } as Row;
    const d = { ...base, sprays: [base.sprays[0]!, fixed, base.sprays[1]!], parcels: [base.parcels[0]!, { ...base.parcels[1]!, opekepe_code: '002' }] as Row[] };
    expect(fillInRecords(d)).toEqual([]);
  });
});

describe('the correction row that fills the gaps (ar-2a)', () => {
  const ctx = { movements: [] as Row[], lotBalance: undefined };
  const ids = { spray: 's1-fix', moveIn: 'a', moveOut: 'b' };
  const fixedParcels = [base.parcels[0]!, { ...base.parcels[1]!, opekepe_code: '002' }] as Row[];
  it('a correction that adds the start and the BBCH stage leaves the list; the original stays as it was', () => {
    const r = buildCorrection(base.sprays[0]!, { dose: '0.025', doseUnit: 'ml/str', sprayedAt: '2026-11-20T08:00:00Z', applicatorId: 'w1', qty: '', water: '', note: '', reason: 'filled in for inspection', startedAt: '2026-11-20T07:00:00Z', bbch: '12' }, ctx, F, '2026-11-29T08:00:00Z', ids);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(base.sprays[0]).not.toHaveProperty('bbch');
    expect(fillInRecords({ ...base, parcels: fixedParcels, sprays: [base.sprays[0]!, r.spray, base.sprays[1]!] })).toEqual([]);
  });
  it('escape attempts: an invalid BBCH or a start after the end is refused, and no value appears when none is typed', () => {
    const input = { dose: '0.025', doseUnit: 'ml/str' as const, sprayedAt: '2026-11-20T08:00:00Z', applicatorId: 'w1', qty: '', water: '', note: '', reason: 'x' };
    const bad = buildCorrection(base.sprays[0]!, { ...input, bbch: '1x' }, ctx, F, '2026-11-29T08:00:00Z', ids);
    expect(bad.ok).toBe(false);
    const late = buildCorrection(base.sprays[0]!, { ...input, startedAt: '2026-11-20T09:00:00Z' }, ctx, F, '2026-11-29T08:00:00Z', ids);
    expect(late.ok).toBe(false);
    const none = buildCorrection(base.sprays[0]!, input, ctx, F, '2026-11-29T08:00:00Z', ids);
    expect(none.ok && none.spray).toMatchObject({ amends_id: 's1' });
    expect(none.ok && 'bbch' in none.spray).toBe(false);
    expect(none.ok && 'started_at' in none.spray).toBe(false);
  });
});

describe('two lists: what the owner can fix and what needs the agronomist or a source (tp-3)', () => {
  const celery = { ...base, crops: [{ id: 'c1', farm_id: F, slug: 'celery' }] as Row[], sprays: [base.sprays[1]!], links: [base.links[2]!] };   // s2 is complete except the crop code, left empty on purpose
  it('a record lacking only the EPPO code is NOT in the owner list but is still listed under «needs a source»; the full list and the exports are unchanged', () => {
    const sp = fillInSplit(celery);
    expect(sp.fixable).toEqual([]);
    expect(sp.needsSource.map((r) => [r.sprayId, r.items.map((i) => i.code)])).toEqual([['s2', ['missing_eppo_code']]]);
    expect(fillInRecords(celery).map((r) => r.sprayId)).toEqual(['s2']);                  // the record is never dropped
    expect(machineLines(celery, { name: '', vatId: '' })[0]!.eppo_code).toBe('');          // the machine file still says «empty», nothing invented
  });
  it('a record lacking both goes in both lists, each with only its own items; a spinach record with no gaps is in neither', () => {
    const both = { ...celery, links: [{ id: 'l3', farm_id: F, job_id: 'j2', planting_id: 'pl1' }] as Row[] };
    const sp = fillInSplit(both);
    expect(sp.fixable[0]!.items.map((i) => i.code)).toEqual(['missing_treated_area']);
    expect(sp.needsSource[0]!.items.map((i) => i.code)).toEqual(['missing_eppo_code']);
    const none = fillInSplit({ ...base, sprays: [base.sprays[1]!], links: [base.links[2]!] });
    expect(none.fixable).toEqual([]); expect(none.needsSource).toEqual([]);
  });
  it('every other gap stays in the owner list (escape attempt: nothing but the EPPO code is moved out)', () => {
    const sp = fillInSplit(base);
    expect(sp.fixable.map((r) => r.sprayId)).toEqual(['s1']);
    expect(sp.needsSource).toEqual([]);
  });
});
