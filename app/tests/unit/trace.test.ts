import { describe, expect, it } from 'vitest';
import { DEMO_FARM_ID } from '../../src/config';
import type { Row } from '../../src/db/schema';
import { traceLot, type TraceData } from '../../src/summary/trace';
import { signedLabelFor } from '../helpers/labels';

// ar-4a: lot code -> planting, field, sprays of the last 90 days (PHI status from the SIGNED label only), where the crates went. A pure function: it reports, it never decides.
const F = 'f';
const HID = 'abcdef12-0000-4000-8000-000000000001';   // lot code ABCDEF12
const harvest = (over: Record<string, unknown> = {}): Row => ({ id: HID, farm_id: F, planting_id: 'pl', cut_by: 'w', crates_str: '12', harvested_at: '2026-11-20T08:00:00Z', ...over });
const spray = (over: Record<string, unknown> = {}): Row => ({ id: 's1', farm_id: F, job_id: 'j1', product_id: 'pq', sprayed_at: '2026-11-10T06:00:00Z', phi_days: '3', rei_hours: '24', ...over });
const base = (over: Partial<TraceData> = {}): TraceData => ({
  farmId: F,
  harvests: [harvest()],
  plantings: [{ id: 'pl', farm_id: F, parcel_id: 'pa', crop_id: 'cx', sown_on: '2026-10-01' }],
  parcels: [{ id: 'pa', farm_id: F, name: 'North', opekepe_code: 'OSDE-9' }],
  links: [{ id: 'l1', farm_id: F, job_id: 'j1', planting_id: 'pl' }],
  jobs: [{ id: 'j1', farm_id: F, kind: 'spray', status: 'done' }],
  sprays: [spray()],
  labels: [signedLabelFor('pq', 'cx', '3', '24', F)],
  products: [{ id: 'pq', farm_id: F, name: 'Prod Q', reg_no: '12345' }],
  destinations: { [HID]: { d: 'dispatch', name: 'Client A', phone: '6900000000' } },
  kaek: { pa: '123456789012' },
  ...over,
});
const ok = (d: TraceData, code = 'ABCDEF12') => { const t = traceLot(code, d); if (!t.found) throw new Error(`not found: ${t.reason}`); return t; };

describe('traceLot', () => {
  it('walks from the lot code to planting, field (ΟΣΔΕ, ΚΑΕΚ), sowing day, spray and destination', () => {
    const t = ok(base());
    expect(t.harvest).toMatchObject({ id: HID, day: '2026-11-20', crates: 12 });
    expect(t.planting).toMatchObject({ id: 'pl', sownOn: '2026-10-01' });
    expect(t.parcel).toEqual({ id: 'pa', name: 'North', osde: 'OSDE-9', kaek: '123456789012' });
    expect(t.sprays).toEqual([{ id: 's1', at: '2026-11-10T06:00:00Z', day: '2026-11-10', timeKnown: true, productId: 'pq', product: 'Prod Q', regNo: '12345', phi: { state: 'over', endsAt: '2026-11-13T06:00:00Z' } }]);
    expect(t.destination).toEqual({ kind: 'direct', receiver: 'Client A', day: '2026-11-20' });
  });
  it('the lot code is read case-insensitively and trimmed; an empty or unknown code finds nothing', () => {
    expect(traceLot(' abcdef12 ', base()).found).toBe(true);
    expect(traceLot('', base())).toEqual({ found: false, reason: 'unknown' });
    expect(traceLot('00000000', base())).toEqual({ found: false, reason: 'unknown' });
  });
  it('two harvests with the same lot code are ambiguous, never guessed', () => {
    const d = base({ harvests: [harvest(), harvest({ id: 'abcdef12-1111-4000-8000-000000000002' })] });
    expect(traceLot('ABCDEF12', d)).toEqual({ found: false, reason: 'ambiguous' });
  });
  it('a deleted harvest is not found', () => {
    expect(traceLot('ABCDEF12', base({ harvests: [harvest({ deleted_at: '2026-11-21T00:00:00Z' })] }))).toEqual({ found: false, reason: 'unknown' });
  });

  describe('PHI status at the cut, from the signed label only', () => {
    it('no label at all = unknown (never a default)', () => { expect(ok(base({ labels: [] })).sprays[0]?.phi).toEqual({ state: 'unknown' }); });
    it('an UNSIGNED label with values = unknown', () => {
      const { sign_off: _s, ...unsigned } = signedLabelFor('pq', 'cx', '3', '24', F);
      expect(ok(base({ labels: [unsigned as Row] })).sprays[0]?.phi).toEqual({ state: 'unknown' });
    });
    it('a typed PHI on the spray without a signed label never makes it known', () => {
      expect(ok(base({ labels: [], sprays: [spray({ phi_days: '1', phi_source: 'manual' })] })).sprays[0]?.phi).toEqual({ state: 'unknown' });
    });
    it('the cut inside the label period says running', () => {
      expect(ok(base({ harvests: [harvest({ harvested_at: '2026-11-12T08:00:00Z' })] })).sprays[0]?.phi).toEqual({ state: 'running', endsAt: '2026-11-13T06:00:00Z' });
    });
    it('the exact end instant is not yet over', () => {
      expect(ok(base({ harvests: [harvest({ harvested_at: '2026-11-13T06:00:00Z' })] })).sprays[0]?.phi.state).toBe('running');
    });
    it('escape attempt: a stored SHORT period cannot shorten the signed label; a stored LONGER one extends it', () => {
      const short = base({ harvests: [harvest({ harvested_at: '2026-11-12T08:00:00Z' })], sprays: [spray({ phi_days: '1' })] });
      expect(ok(short).sprays[0]?.phi).toEqual({ state: 'running', endsAt: '2026-11-13T06:00:00Z' });
      expect(ok(base({ sprays: [spray({ phi_days: '30' })] })).sprays[0]?.phi).toMatchObject({ state: 'running' });
    });
    it('a missing registration number stays missing', () => {
      expect(ok(base({ products: [{ id: 'pq', farm_id: F, name: 'Prod Q' }] })).sprays[0]).toMatchObject({ product: 'Prod Q', regNo: undefined });
    });
  });

  describe('the 90-day window (Europe/Athens days)', () => {
    const at = (iso: string): Partial<TraceData> => ({ sprays: [spray({ sprayed_at: iso })] });
    it('day 90 before the harvest day is in, day 91 is out', () => {
      expect(ok(base(at('2026-08-22T10:00:00Z'))).sprays).toHaveLength(1);
      expect(ok(base(at('2026-08-21T10:00:00Z'))).sprays).toHaveLength(0);
    });
    it('the day is the Athens day, not the UTC day: 22:30Z on 21 Aug is already 22 Aug in Athens', () => {
      expect(ok(base(at('2026-08-21T22:30:00Z'))).sprays).toHaveLength(1);
    });
    it('a spray after the cut is not part of the lot', () => {
      expect(ok(base(at('2026-11-20T09:00:00Z'))).sprays).toHaveLength(0);
    });
  });

  describe('which sprays count', () => {
    it('a correction replaces the row it amends', () => {
      const d = base({ sprays: [spray(), spray({ id: 's2', sprayed_at: '2026-11-11T06:00:00Z', amends_id: 's1' })] });
      expect(ok(d).sprays.map((s) => s.id)).toEqual(['s2']);
    });
    it('a cancelled or deleted job, or a deleted spray row, is not counted', () => {
      expect(ok(base({ jobs: [{ id: 'j1', farm_id: F, kind: 'spray', status: 'cancelled' }] })).sprays).toHaveLength(0);
      expect(ok(base({ jobs: [{ id: 'j1', farm_id: F, kind: 'spray', status: 'done', deleted_at: '2026-11-11T00:00:00Z' }] })).sprays).toHaveLength(0);
      expect(ok(base({ sprays: [spray({ deleted_at: '2026-11-11T00:00:00Z' })] })).sprays).toHaveLength(0);
    });
    it('several sprays are listed oldest first; a job on another planting is not included', () => {
      const d = base({
        links: [{ id: 'l1', farm_id: F, job_id: 'j1', planting_id: 'pl' }, { id: 'l2', farm_id: F, job_id: 'j2', planting_id: 'pl' }, { id: 'l3', farm_id: F, job_id: 'j3', planting_id: 'other' }],
        sprays: [spray({ id: 'b', job_id: 'j2', sprayed_at: '2026-11-15T06:00:00Z' }), spray({ id: 'a' }), spray({ id: 'c', job_id: 'j3', sprayed_at: '2026-11-12T06:00:00Z' })],
        jobs: [{ id: 'j1', farm_id: F, status: 'done' }, { id: 'j2', farm_id: F, status: 'done' }, { id: 'j3', farm_id: F, status: 'done' }],
      });
      expect(ok(d).sprays.map((s) => s.id)).toEqual(['a', 'b']);
    });
  });

  describe('unreadable times are never dropped', () => {
    const unk = { state: 'unknown' };
    it('escape attempt: a spray time «garbage» or missing stays listed as time-unknown with an unknown PHI', () => {
      const bad = ok(base({ sprays: [spray({ sprayed_at: 'garbage' })] })).sprays;
      expect(bad).toEqual([expect.objectContaining({ id: 's1', timeKnown: false, day: undefined, phi: unk })]);
      const { sprayed_at: _gone, ...none } = spray();
      expect(ok(base({ sprays: [none as Row] })).sprays).toEqual([expect.objectContaining({ id: 's1', at: undefined, timeKnown: false, phi: unk })]);
    });
    it('an unreadable harvest time keeps the lot and lists EVERY linked spray as time-unknown (no silent empty list)', () => {
      const t = ok(base({ harvests: [harvest({ harvested_at: 'bad' })], sprays: [spray(), spray({ id: 's2', sprayed_at: '2020-01-01T00:00:00Z' })] }));
      expect(t.harvest.day).toBeUndefined();
      expect(t.destination.day).toBeUndefined();
      expect(t.sprays.map((s) => [s.id, s.timeKnown, s.phi])).toEqual([['s2', false, unk], ['s1', false, unk]]);
    });
    it('readable sprays come first, time-unknown ones last', () => {
      expect(ok(base({ sprays: [spray({ id: 'a', sprayed_at: 'garbage' }), spray({ id: 'b' })] })).sprays.map((s) => s.id)).toEqual(['b', 'a']);
    });
  });

  it('the parcel row\'s ΚΑΕΚ wins over the one typed on the phone', () => {
    expect(ok(base({ parcels: [{ id: 'pa', farm_id: F, name: 'North', kaek: '111111111111' }], kaek: { pa: '222222222222' } })).parcel?.kaek).toBe('111111111111');
    expect(ok(base({ parcels: [{ id: 'pa', farm_id: F, name: 'North' }], kaek: { pa: '222222222222' } })).parcel?.kaek).toBe('222222222222');
  });

  describe('where the crates went', () => {
    it('a harvest at 22:30Z is already the NEXT Athens day: day, window end and destination follow it', () => {
      const d = base({ harvests: [harvest({ harvested_at: '2026-11-20T22:30:00Z' })], sprays: [spray({ id: 'a', sprayed_at: '2026-08-23T10:00:00Z' }), spray({ id: 'b', sprayed_at: '2026-08-22T10:00:00Z' })] });
      const t = ok(d);
      expect(t.harvest.day).toBe('2026-11-21');
      expect(t.destination.day).toBe('2026-11-21');
      expect(t.sprays.map((s) => s.id)).toEqual(['a']);   // 21 Nov - 90 days = 23 Aug (a is in, b is day 91); by the UTC day the window would start 22 Aug
    });
    it('store: the day is the harvest day and no receiver is carried', () => {
      expect(ok(base({ destinations: { [HID]: { d: 'store', name: 'x' } } })).destination).toEqual({ kind: 'store', day: '2026-11-20' });
    });
    it('no record = unknown; the receiver phone never reaches the output', () => {
      expect(ok(base({ destinations: {} })).destination).toEqual({ kind: 'unknown', day: '2026-11-20' });
      expect(JSON.stringify(ok(base()))).not.toContain('6900000000');
    });
  });

  describe('Demo leak (rows of one farm pointing at the other farm\'s ids)', () => {
    it('a Demo spray, link and job that point at the REAL planting never enter the real trace', () => {
      const d = base({
        links: [...base().links, { id: 'dl', farm_id: DEMO_FARM_ID, job_id: 'dj', planting_id: 'pl' }],
        jobs: [...base().jobs, { id: 'dj', farm_id: DEMO_FARM_ID, status: 'done' }],
        sprays: [...base().sprays, spray({ id: 'ds', farm_id: DEMO_FARM_ID, job_id: 'dj', sprayed_at: '2026-11-11T06:00:00Z' })],
      });
      expect(ok(d).sprays.map((s) => s.id)).toEqual(['s1']);
    });
    it('a Demo spray carrying a REAL job id is not counted either', () => {
      const d = base({ sprays: [...base().sprays, spray({ id: 'ds', farm_id: DEMO_FARM_ID, sprayed_at: '2026-11-11T06:00:00Z' })] });
      expect(ok(d).sprays.map((s) => s.id)).toEqual(['s1']);
    });
    it('a Demo link row and a Demo job row with the real ids point at the real planting: the real spray is still the only one, and a Demo cancelled job cannot hide it', () => {
      const d = base({
        links: [...base().links, { id: 'dl', farm_id: DEMO_FARM_ID, job_id: 'dj', planting_id: 'pl' }],
        jobs: [...base().jobs, { id: 'j1', farm_id: DEMO_FARM_ID, status: 'cancelled' }, { id: 'dj', farm_id: DEMO_FARM_ID, status: 'done' }],
        sprays: [...base().sprays, spray({ id: 'ds', job_id: 'dj', sprayed_at: '2026-11-11T06:00:00Z' })],   // a REAL-farm spray on a job that exists only as a Demo link
      });
      expect(ok(d).sprays.map((s) => s.id)).toEqual(['s1']);
    });
    it('a Demo link to the real planting is not followed (real spray on that Demo-only job id)', () => {
      const d = base({ links: [{ id: 'dl', farm_id: DEMO_FARM_ID, job_id: 'j1', planting_id: 'pl' }] });
      expect(ok(d).sprays).toEqual([]);
    });
    it('a Demo label, product or parcel under the real ids is not used', () => {
      const d = base({
        labels: [signedLabelFor('pq', 'cx', '3', '24', DEMO_FARM_ID)], products: [{ id: 'pq', farm_id: DEMO_FARM_ID, name: 'Demo prod', reg_no: '999' }],
        parcels: [{ id: 'pa', farm_id: DEMO_FARM_ID, name: 'Demo parcel', opekepe_code: 'D' }],
      });
      const t = ok(d);
      expect(t.sprays[0]).toMatchObject({ product: undefined, regNo: undefined, phi: { state: 'unknown' } });
      expect(t.parcel).toBeUndefined();
    });
    it('a REAL harvest whose planting row is Demo gets no field, no sowing day and an unknown PHI; a Demo harvest is never found from the real farm', () => {
      const t = ok(base({ plantings: [{ id: 'pl', farm_id: DEMO_FARM_ID, parcel_id: 'pa', crop_id: 'cx', sown_on: '2026-10-01' }] }));
      expect(t.planting.sownOn).toBeUndefined();
      expect(t.parcel).toBeUndefined();
      expect(t.sprays.map((s) => s.phi)).toEqual([{ state: 'unknown' }]);
      expect(traceLot('ABCDEF12', base({ harvests: [harvest({ farm_id: DEMO_FARM_ID })] }))).toEqual({ found: false, reason: 'unknown' });
    });
    it('the Demo farm does not trace the real farm\'s lots', () => {
      expect(traceLot('ABCDEF12', { ...base(), farmId: DEMO_FARM_ID })).toEqual({ found: false, reason: 'unknown' });
    });
  });
});
