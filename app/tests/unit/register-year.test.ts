import { describe, expect, it } from 'vitest';
import type { Row } from '../../src/db/schema';
import { filterRegisterYear, registerYears } from '../../src/export/year';
import { machineLines, warningLines } from '../../src/export/machine';
import { acceptedSprays } from '../../src/spray/spray';

const F = 'f';
// Athens is UTC+2 in winter: 21:30Z on 31 Dec is 23:30 there (still 2026); 22:30Z is 00:30 on 1 Jan (2027).
const base = { farm_id: F, product_id: 'pr1', applicator_id: 'w1', dose_str: '0.025', dose_unit: 'ml/str' };
const sprays = [
  { ...base, id: 'a', job_id: 'ja', sprayed_at: '2026-12-31T21:30:00Z', created_at: '2026-12-31T21:31:00Z' },
  { ...base, id: 'a2', job_id: 'ja', sprayed_at: '2026-12-31T21:30:00Z', created_at: '2027-01-10T09:00:00Z', amends_id: 'a', amend_reason: 'dose' },
  { ...base, id: 'b', job_id: 'jb', sprayed_at: '2026-12-31T22:30:00Z', created_at: '2027-01-01T00:31:00Z' },
] as Row[];
const links = [{ id: 'l1', farm_id: F, job_id: 'ja', planting_id: 'pl1', area_str_treated: '0.25' }, { id: 'l2', farm_id: F, job_id: 'jb', planting_id: 'pl1', area_str_treated: '0.25' }] as Row[];
const data = {
  sprays, links, plantings: [{ id: 'pl1', farm_id: F, parcel_id: 'pa1', crop_id: 'c1' }] as Row[], parcels: [{ id: 'pa1', farm_id: F, name: 'Κάτω Κάμπος' }] as Row[],
  crops: [{ id: 'c1', farm_id: F, slug: 'spinach' }] as Row[], products: [{ id: 'pr1', farm_id: F, name: 'Kocide', reg_no: '123/45' }] as Row[], workers: [{ id: 'w1', farm_id: F, name: 'Γιώργος' }] as Row[],
};
const ids = (d: { sprays: readonly Row[] }) => acceptedSprays(d.sprays).map((s) => s.id);

describe('the register export by application year (tp-6)', () => {
  it('the default is all: nothing is filtered', () => {
    expect(filterRegisterYear(data, undefined)).toBe(data);
    expect(ids(data)).toEqual(['a2', 'b']);
  });
  it('a spraying at 23:30 Athens on 31 Dec 2026 and its 2027 correction are both in the 2026 file; 00:30 on 1 Jan 2027 is in 2027', () => {
    expect(filterRegisterYear(data, '2026').sprays.map((s) => s.id)).toEqual(['a', 'a2']);
    expect(ids(filterRegisterYear(data, '2026'))).toEqual(['a2']);
    expect(ids(filterRegisterYear(data, '2027'))).toEqual(['b']);
    expect(machineLines(filterRegisterYear(data, '2026'), { name: 'n', vatId: 'v' }).map((l) => l.record_id)).toEqual(['a2']);
    const w = warningLines(filterRegisterYear(data, '2027'));
    expect(new Set(w.map((x) => x.record_id))).toEqual(new Set(['b']));
    expect(w.length).toBeGreaterThan(0);
    const h = warningLines(filterRegisterYear(data, '2026'), { name: '', vatId: '' });
    expect(h.filter((x) => x.warning_code === 'missing_holder').map((x) => x.record_id)).toEqual(['a2']);   // the holder warning follows the year too, one line per record in that year
  });
  it('a correction follows the ORIGINAL record even when its own date is moved into the next year', () => {
    const moved = { ...data, sprays: [sprays[0]!, { ...sprays[1]!, sprayed_at: '2027-02-01T08:00:00Z' }, sprays[2]!] as Row[] };
    expect(ids(filterRegisterYear(moved, '2026'))).toEqual(['a2']);
    expect(ids(filterRegisterYear(moved, '2027'))).toEqual(['b']);
  });
  it('the years offered are the years of the records (original year), newest last', () => {
    expect(registerYears(data.sprays)).toEqual(['2026', '2027']);
  });
  it('escape attempt: no record is lost and no row is changed. Every record is in some year file; a record with an unreadable date is in every year file', () => {
    const odd = { ...data, sprays: [...sprays, { ...base, id: 'x', job_id: 'jx', sprayed_at: 'not a date', created_at: '2026-01-01T00:00:00Z' } as Row] };
    const copy = JSON.stringify(odd.sprays);
    for (const y of ['2026', '2027']) expect(ids(filterRegisterYear(odd, y))).toContain('x');
    const union = new Set(['2026', '2027'].flatMap((y) => ids(filterRegisterYear(odd, y))));
    expect([...union].sort()).toEqual(acceptedSprays(odd.sprays).map((s) => String(s.id)).sort());
    expect(JSON.stringify(odd.sprays)).toBe(copy);
    expect(registerYears(odd.sprays)).toEqual(['2026', '2027']);
  });
  it('a correction whose original is not on this phone keeps its own year (nothing is dropped)', () => {
    const lone = { ...data, sprays: [{ ...sprays[1]!, amends_id: 'gone' }] as Row[] };
    expect(ids(filterRegisterYear(lone, '2026'))).toEqual(['a2']);
  });
});
