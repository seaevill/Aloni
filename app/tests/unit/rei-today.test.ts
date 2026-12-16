import { describe, expect, it } from 'vitest';
import type { Row } from '../../src/db/schema';
import { reiForPlantings, reiToday } from '../../src/summary/rei';
import { signedLabelFor } from '../helpers/labels';

// Σήμερα re-entry line: shows only what the signed label says; an unknown REI says «unknown», never «free».
const parcels: Row[] = [{ id: 'P', farm_id: 'f', name: 'Βόρειο' }, { id: 'Q', farm_id: 'f', name: 'Νότιο' }];
const pls: Row[] = [{ id: 'x1', farm_id: 'f', parcel_id: 'P', crop_id: 'cx' }, { id: 'y1', farm_id: 'f', parcel_id: 'Q', crop_id: 'cx' }];
const links = (job: string, planting: string): Row[] => [{ id: `l-${job}`, farm_id: 'f', job_id: job, planting_id: planting }];
const spray = (over: Record<string, unknown> = {}): Row => ({ id: 's1', farm_id: 'f', job_id: 'j1', product_id: 'pq', sprayed_at: '2026-11-29T05:30:00Z', phi_days: '3', rei_hours: '24', ...over });
const NOW = '2026-11-29T06:00:00Z';
const TODAY = '2026-11-29';

describe('reiToday', () => {
  it('a field sprayed today with a signed 24 h REI shows running until the label end', () => {
    expect(reiToday(parcels, NOW, TODAY, pls, links('j1', 'x1'), [spray()], [signedLabelFor('pq', 'cx', '3', '24')])).toEqual([{ parcelId: 'P', parcel: 'Βόρειο', state: 'running', until: '2026-11-30T05:30:00Z' }]);
  });
  it('escape attempt: a typed SHORT REI (1 h) cannot shorten the signed label (24 h)', () => {
    const r = reiToday(parcels, NOW, TODAY, pls, links('j1', 'x1'), [spray({ rei_hours: '1' })], [signedLabelFor('pq', 'cx', '3', '24')]);
    expect(r[0]).toMatchObject({ state: 'running', until: '2026-11-30T05:30:00Z' });
  });
  it('escape attempt: no signed label for the crop = unknown, never free', () => {
    const r = reiToday(parcels, NOW, TODAY, pls, links('j1', 'x1'), [spray()], []);
    expect(r).toEqual([{ parcelId: 'P', parcel: 'Βόρειο', state: 'unknown', until: '' }]);
  });
  it('an unreadable «now» is unknown for a field sprayed today, never free', () => {
    expect(reiToday(parcels, 'Invalid Date', TODAY, pls, links('j1', 'x1'), [spray()], [signedLabelFor('pq', 'cx', '3', '24')])[0]).toMatchObject({ state: 'unknown' });
  });
  it('a field never sprayed, or whose REI is over, has no line', () => {
    expect(reiToday(parcels, NOW, TODAY, pls, [], [], [])).toEqual([]);
    expect(reiToday(parcels, '2026-12-05T06:00:00Z', '2026-12-05', pls, links('j1', 'x1'), [spray()], [signedLabelFor('pq', 'cx', '3', '24')])).toEqual([]);
  });
  it('a running REI from yesterday evening still shows; an old unknown spray (not today) does not', () => {
    const y = spray({ sprayed_at: '2026-11-28T20:00:00Z' });
    expect(reiToday(parcels, NOW, TODAY, pls, links('j1', 'x1'), [y], [signedLabelFor('pq', 'cx', '3', '48')])[0]).toMatchObject({ state: 'running', until: '2026-11-30T20:00:00Z' });
    expect(reiToday(parcels, NOW, TODAY, pls, links('j1', 'x1'), [y], [])).toEqual([]);
  });
  it('the Athens day decides «today»: 22:30Z on the 28th is already the 29th in Athens', () => {
    expect(reiToday(parcels, NOW, TODAY, pls, links('j1', 'x1'), [spray({ sprayed_at: '2026-11-28T22:30:00Z' })], [])).toHaveLength(1);
    expect(reiToday(parcels, NOW, TODAY, pls, links('j1', 'x1'), [spray({ sprayed_at: '2026-11-28T21:59:59Z' })], [])).toEqual([]);
  });
  it('an amended spray counts once, by its amending row; unknown lines come first; deleted parcels are skipped', () => {
    const s = [spray(), spray({ id: 's2', amends_id: 's1', rei_hours: '24' }), spray({ id: 's3', job_id: 'j2' })];
    const r = reiToday([...parcels, { id: 'D', farm_id: 'f', name: 'x', deleted_at: 'z' }], NOW, TODAY, pls, [...links('j1', 'x1'), ...links('j2', 'y1')], s, [signedLabelFor('pq', 'cx', '3', '24')].map((l) => ({ ...l })));
    expect(r.map((l) => l.parcelId)).toEqual(['P', 'Q']);
  });
});

// lp-11: the job form shows the re-entry lines of the chosen plantings' fields only (display; the job is never blocked by this).
describe('reiForPlantings', () => {
  const lines = () => reiToday(parcels, NOW, TODAY, pls, [...links('j1', 'x1'), ...links('j2', 'y1')], [spray(), spray({ id: 's2', job_id: 'j2' })], [signedLabelFor('pq', 'cx', '3', '24')]);
  it('a chosen planting on a field with a running REI gets that field line (same lines as Σήμερα)', () => {
    expect(reiForPlantings(lines(), [pls[0]!])).toEqual(lines().filter((l) => l.parcelId === 'P'));
    expect(reiForPlantings(lines(), [pls[0]!])).toEqual([{ parcelId: 'P', parcel: 'Βόρειο', state: 'running', until: '2026-11-30T05:30:00Z' }]);
  });
  it('escape: nothing chosen, or a planting on a field with no REI, shows no line', () => {
    expect(reiForPlantings(lines(), [])).toEqual([]);
    expect(reiForPlantings(reiToday(parcels, NOW, TODAY, pls, links('j1', 'x1'), [spray()], [signedLabelFor('pq', 'cx', '3', '24')]), [pls[1]!])).toEqual([]);
  });
  it('an unsigned label stays «unknown» in the form, as on Σήμερα (never free, never hidden)', () => {
    expect(reiForPlantings(reiToday(parcels, NOW, TODAY, pls, links('j1', 'x1'), [spray()], []), [pls[0]!])).toEqual([{ parcelId: 'P', parcel: 'Βόρειο', state: 'unknown', until: '' }]);
  });
  it('escape: parcels unreadable (no parcel rows, unreadable flag) and a planting chosen keeps the unnamed «unknown» line; nothing chosen shows none', () => {
    const l = reiToday([], NOW, TODAY, pls, links('j1', 'x1'), [spray()], [signedLabelFor('pq', 'cx', '3', '24')], true);
    expect(reiForPlantings(l, [pls[0]!])).toEqual([{ parcelId: '', parcel: '', state: 'unknown', until: '' }]);
    expect(reiForPlantings(l, [])).toEqual([]);
  });
});
