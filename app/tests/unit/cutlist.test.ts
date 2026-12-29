import { describe, expect, it } from 'vitest';
import { cutToday, cutFreeWhy, cropCutCount } from '../../src/summary/cutlist';
import type { Row } from '../../src/db/schema';
import { signedLabelFor } from '../helpers/labels';

// T8: one line per growing planting; a parcel with nothing growing says so and is not counted as «free».
const parcels: Row[] = [{ id: 'p1', farm_id: 'f', name: 'Κάτω Κάμπος' }, { id: 'p2', farm_id: 'f', name: 'Άδειο' }];
const plantings: Row[] = [
  { id: 'a', farm_id: 'f', parcel_id: 'p1', crop_id: 'spinach', status: 'growing' },
  { id: 'b', farm_id: 'f', parcel_id: 'p1', crop_id: 'rocket', status: 'growing' },
  { id: 'c', farm_id: 'f', parcel_id: 'p2', crop_id: 'rocket', status: 'finished' },
];
const name = (id: unknown): string => String(id);
const NOW = '2026-11-19T10:00:00Z';
const LABS: Row[] = ['spinach', 'rocket', 'dill'].map((c) => signedLabelFor('pq', c, '7', '24', 'f'));      // the SIGNED label of each crop for the sprayed product (the gate reads only these)

describe('cutToday', () => {
  it('no sprays: both plantings are free, the empty parcel has no planting and is not counted free', () => {
    const r = cutToday(parcels, plantings, [], [], name, NOW, LABS);
    expect(r.lines.map((l) => [l.crop, l.state])).toEqual([['spinach', 'free'], ['rocket', 'free']]);
    expect(r.noPlanting.map((p) => p.id)).toEqual(['p2']);
    expect([r.freeParcels, r.heldParcels]).toEqual([1, 0]);
  });
  it('a spray with a missing waiting period holds ONLY the sprayed planting (unknown), the other stays free', () => {
    const links: Row[] = [{ id: 'l1', farm_id: 'f', job_id: 'j1', planting_id: 'a' }];
    const sprays: Row[] = [{ id: 's1', farm_id: 'f', job_id: 'j1', product_id: 'pq', sprayed_at: '2026-11-18T08:00:00Z' }];
    const r = cutToday(parcels, plantings, links, sprays, name, NOW, LABS);
    expect(r.lines.find((l) => l.crop === 'spinach')?.state).not.toBe('free');
    expect(r.lines.find((l) => l.crop === 'rocket')?.state).toBe('free');
    expect([r.freeParcels, r.heldParcels]).toEqual([0, 1]);
  });
  it('a spray with a known waiting period shows the planting as «from» the end date; the other crop stays free', () => {
    const links: Row[] = [{ id: 'l1', farm_id: 'f', job_id: 'j1', planting_id: 'a' }];
    const sprays: Row[] = [{ id: 's1', farm_id: 'f', job_id: 'j1', product_id: 'pq', sprayed_at: '2026-11-18T08:00:00Z', phi_days: '7', rei_hours: '24' }];
    const r = cutToday(parcels, plantings, links, sprays, name, NOW, LABS);
    const sp = r.lines.find((l) => l.crop === 'spinach');
    expect(sp?.state).toBe('from');
    expect(sp?.at.slice(0, 10)).toBe('2026-11-25');
    expect(r.lines.find((l) => l.crop === 'rocket')?.state).toBe('free');
  });
  it('MUST (review): a sprayed planting that is «planned» or «finished» is NOT hidden: it shows as held and its parcel never reads «Χωρίς φύτευση» or free', () => {
    const ps: Row[] = [{ id: 'q1', farm_id: 'f', name: 'Μόνο τελειωμένο' }, { id: 'q2', farm_id: 'f', name: 'Μικτό' }];
    const pl: Row[] = [
      { id: 'x', farm_id: 'f', parcel_id: 'q1', crop_id: 'spinach', status: 'finished' },
      { id: 'y', farm_id: 'f', parcel_id: 'q2', crop_id: 'rocket', status: 'growing' },
      { id: 'z', farm_id: 'f', parcel_id: 'q2', crop_id: 'dill', status: 'planned' },
    ];
    const links: Row[] = [{ id: 'l1', farm_id: 'f', job_id: 'j1', planting_id: 'x' }, { id: 'l2', farm_id: 'f', job_id: 'j2', planting_id: 'z' }];
    const sprays: Row[] = [{ id: 's1', farm_id: 'f', job_id: 'j1', product_id: 'pq', sprayed_at: '2026-11-18T08:00:00Z' }, { id: 's2', farm_id: 'f', job_id: 'j2', product_id: 'pq', sprayed_at: '2026-11-18T08:00:00Z', phi_days: '7', rei_hours: '24' }];
    const r = cutToday(ps, pl, links, sprays, name, NOW, LABS);
    expect(r.noPlanting).toEqual([]);
    expect(r.lines.find((l) => l.id === 'x')?.state).toBe('unknown');
    expect(r.lines.find((l) => l.id === 'z')?.state).toBe('from');
    expect(r.lines.find((l) => l.id === 'y')?.state).toBe('free');
    expect([r.freeParcels, r.heldParcels]).toEqual([0, 2]);
  });
});

// hata-9: «Χωρίς αναμονή» is also what a never-sprayed planting reads, so the sentence «the signed label shows the waiting is over» may be printed only when EVERY free line was sprayed and passed by a signed label.
describe('cutFreeWhy (hata-9)', () => {
  const links: Row[] = [{ id: 'l1', farm_id: 'f', job_id: 'j1', planting_id: 'a' }];
  const sprays: Row[] = [{ id: 's1', farm_id: 'f', job_id: 'j1', product_id: 'pq', sprayed_at: '2026-11-10T08:00:00Z', phi_days: '7', rei_hours: '24' }];
  it('a never-sprayed planting is free but is not «sprayed»: no signed-label sentence', () => {
    const r = cutToday(parcels, plantings, [], [], name, NOW, LABS);
    expect(r.lines.every((l) => l.state === 'free' && !l.sprayed)).toBe(true);
    expect(cutFreeWhy(r.lines)).toBe(false);
  });
  it('a sprayed planting whose waiting is over by a signed label gets the sentence', () => {
    const r = cutToday(parcels, plantings, links, sprays, name, NOW, LABS);
    const a = r.lines.find((l) => l.id === 'a');
    expect([a?.state, a?.sprayed]).toEqual(['free', true]);
    expect(cutFreeWhy(r.lines.filter((l) => l.id === 'a'))).toBe(true);
  });
  it('escape attempt: one sprayed and one never-sprayed free line together do not earn the sentence', () => {
    const r = cutToday(parcels, plantings, links, sprays, name, NOW, LABS);
    expect(r.lines.map((l) => [l.id, l.state, l.sprayed])).toEqual([['a', 'free', true], ['b', 'free', false]]);
    expect(cutFreeWhy(r.lines)).toBe(false);
  });
  it('an unsigned label (a Bora-typed value) is unknown, never free, so it can never earn the sentence', () => {
    const r = cutToday(parcels, plantings, links, sprays, name, NOW, []);
    expect(r.lines.find((l) => l.id === 'a')?.state).toBe('unknown');
    expect(cutFreeWhy(r.lines.filter((l) => l.state === 'free'))).toBe(false);
  });
});

// hata-50 (display only): a planting the per-planting gate calls free keeps state «free» (the gate and the counts are unchanged) but carries its field's re-entry line, so no screen draws it as free.
import { reiByParcel, reiToday } from '../../src/summary/rei';
describe('cutToday with a field re-entry line (hata-50)', () => {
  const links: Row[] = [{ id: 'l1', farm_id: 'f', job_id: 'j1', planting_id: 'a' }];
  const spray: Row[] = [{ id: 's1', farm_id: 'f', job_id: 'j1', product_id: 'pq', sprayed_at: '2026-11-19T07:00:00Z', phi_days: '7', rei_hours: '48' }];
  const rei = reiToday(parcels, NOW, '2026-11-19', plantings, links, spray, LABS);
  it('the sibling planting (not sprayed) stays state free but carries the field line; the sprayed one is held and carries none', () => {
    const r = cutToday(parcels, plantings, links, spray, name, NOW, LABS, reiByParcel(rei));
    const b = r.lines.find((l) => l.id === 'b')!; const a = r.lines.find((l) => l.id === 'a')!;
    expect(b.state).toBe('free'); expect(b.rei).toMatchObject({ parcelId: 'p1', state: 'running' });
    expect(a.state).not.toBe('free'); expect(a.rei).toBeUndefined();
  });
  it('escape attempt: without the line map nothing changes (the gate itself is untouched), and an unsprayed field has no line', () => {
    expect(cutToday(parcels, plantings, links, spray, name, NOW, LABS).lines.every((l) => l.rei === undefined)).toBe(true);
    expect(reiByParcel(reiToday(parcels, NOW, '2026-11-19', plantings, [], [], LABS)).size).toBe(0);
  });
});

// al-01a: the product page counts «Για κοπή: n» from the very list Σήμερα draws.
describe('cropCutCount (al-01a)', () => {
  const one = (status: string, id: string): Row => ({ id, farm_id: 'f', parcel_id: 'p1', crop_id: 'spinach', status });
  const all = [one('growing', 'g'), one('harvesting', 'h'), one('planned', 'pl'), one('finished', 'fi')];
  it('only growing and harvesting plantings count', () => {
    expect(cropCutCount(cutToday(parcels, all, [], [], name, NOW, LABS), 'spinach')).toBe(2);
    expect(cropCutCount(cutToday(parcels, all, [], [], name, NOW, LABS), 'rocket')).toBe(0);
  });
  it('escape attempts: a re-entry line, an unreadable table or a deleted field is never counted', () => {
    const rei = reiByParcel([{ parcelId: 'p1', parcel: 'x', state: 'unknown', until: '' }]);
    expect(cropCutCount(cutToday(parcels, all, [], [], name, NOW, LABS, rei), 'spinach')).toBe(0);
    expect(cropCutCount(cutToday(parcels, all, [], [], name, NOW, LABS, new Map(), true), 'spinach')).toBe(0);
    expect(cropCutCount(cutToday([{ ...parcels[0]!, deleted_at: NOW }], all, [], [], name, NOW, LABS), 'spinach')).toBe(0);
  });
});
