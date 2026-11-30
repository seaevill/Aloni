import { describe, expect, it } from 'vitest';
import type { Row } from '../../src/db/schema';
import { fillInRecords } from '../../src/export/fillin';
import { machineLines, toMachineJson, warningLines } from '../../src/export/machine';

const F = 'f';
const data = {
  sprays: [
    { id: 's1', farm_id: F, job_id: 'j1', product_id: 'pr1', applicator_id: 'w1', sprayed_at: '2026-11-20T08:00:00Z', started_at: '2026-11-20T07:45:00Z', bbch: '09', dose_str: '0.025', dose_unit: 'ml/str', flags: [] },
    { id: 's2', farm_id: F, job_id: 'j2', product_id: 'pr1', applicator_id: 'w1', sprayed_at: '2026-11-21T08:00:00Z', started_at: '2026-11-21T07:45:00Z', bbch: '09', dose_str: '0.025', dose_unit: 'ml/str', flags: [] },
  ] as Row[],
  links: [{ id: 'l1', farm_id: F, job_id: 'j1', planting_id: 'pl1', area_str_treated: '0.25' }, { id: 'l2', farm_id: F, job_id: 'j2', planting_id: 'pl1', area_str_treated: '0.25' }] as Row[],
  plantings: [{ id: 'pl1', farm_id: F, parcel_id: 'pa1', crop_id: 'c1' }] as Row[], parcels: [{ id: 'pa1', farm_id: F, name: 'Κάτω Κάμπος', opekepe_code: '001' }] as Row[],
  crops: [{ id: 'c1', farm_id: F, slug: 'spinach' }] as Row[], products: [{ id: 'pr1', farm_id: F, name: 'Kocide', reg_no: '123/45' }] as Row[], workers: [{ id: 'w1', farm_id: F, name: 'Γιώργος' }] as Row[],
};
const codes = (h?: { name: string; vatId: string }) => warningLines(data, h).map((w) => w.record_id + ':' + w.warning_code);

describe('the warnings file names a missing holder (tp-5)', () => {
  it('an empty holder name gives missing_holder on every record; so does an empty ΑΦΜ; whitespace counts as empty', () => {
    expect(codes()).toEqual([]);                                                              // no holder given: nothing is said (the old call)
    expect(codes({ name: '', vatId: '123456789' })).toEqual(['s1:missing_holder', 's2:missing_holder']);
    expect(codes({ name: 'Bora Farm', vatId: '' })).toEqual(['s1:missing_holder', 's2:missing_holder']);
    expect(codes({ name: '  ', vatId: ' ' })).toEqual(['s1:missing_holder', 's2:missing_holder']);
  });
  it('escape attempt: a complete holder gives no such code, and the code never writes a holder into the lines', () => {
    expect(codes({ name: 'Bora Farm', vatId: '123456789' })).toEqual([]);
    expect(machineLines(data, { name: '', vatId: '' }).every((l) => l.holder_name === '' && l.holder_vat_id === '')).toBe(true);   // nothing invented, the columns stay empty
  });
  it('the JSON export carries the same warning, and the fill-in list points at Πληροφορίες (target info) only when a holder is given', () => {
    const json = JSON.parse(toMachineJson(data, { name: '', vatId: '' }, '2026-11-21T10:00:00+02:00')) as { warnings: Array<{ warning_code: string }> };
    expect(json.warnings.map((w) => w.warning_code)).toEqual(['missing_holder', 'missing_holder']);
    expect(fillInRecords(data)).toEqual([]);
    const recs = fillInRecords(data, { name: '', vatId: '' });
    expect(recs.map((r) => r.items)).toEqual([[{ code: 'missing_holder', target: 'info' }], [{ code: 'missing_holder', target: 'info' }]]);
  });
});
