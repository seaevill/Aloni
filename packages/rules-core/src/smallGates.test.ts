import { describe, expect, it } from 'vitest';
import { known, parseDecimal, runRules, type Output, type Snapshot } from './index';
import { salinityReading } from './salinity';
import { supplyTable } from './supply';

// ev-35: three small gates of the decision engine. A missing check or a missing rule status is said out loud (never an empty list that reads as «all clear»),
// and the farm's day is the Athens day (never the UTC day).
const base: Snapshot = { asOf: '2026-11-20T00:00:00Z', plantings: [{ id: 'pl', parcelId: 'p', cropId: 'crop' }], uses: [], tasks: [], ruleStatus: {}, parcelsForInfo: [], draftJobs: [], products: [], jobs: [] };
const dec = (s: string) => { const r = parseDecimal(s); if (!r.known) throw new Error(s); return r.value; };

describe('REG dose: a draft spray with no dose check is blocked as «dose check unknown»', () => {
  const draft = { id: 'D1', kind: 'spray', plantingIds: ['pl'], productId: 'prod' };
  const regBlocks = (s: Snapshot): Output[] => runRules(s).filter((o) => o.rule_id === 'REG' && o.category === 'dose_check_unknown');
  it('no doseChecks at all: the draft carries the spray veto with reason dose_unknown', () => {
    const o = regBlocks({ ...base, draftJobs: [draft] });
    expect(o).toHaveLength(1);
    expect(o[0].kind).toBe('block');
    expect(o[0].vetoes).toEqual([{ by: 'REG', vetoed: 'spray', job_id: 'D1', reason: 'dose_unknown' }]);
  });
  it('doseChecks exist but none for this draft: still blocked; the draft that HAS a check is not blocked twice', () => {
    const s: Snapshot = { ...base, draftJobs: [draft, { ...draft, id: 'D2' }], doseChecks: [{ jobId: 'D2', target: null, dose: dec('0.1'), unit: 'l/str' }] };
    const ids = regBlocks(s).map((o) => o.values.job_id).sort();
    expect(ids).toEqual(['D1', 'D2']); // D2 has a check but no label row, so ITS own block is the existing one: exactly one each
  });
  it('escape attempt: a check naming another job id does not clear the draft; a non-spray draft is not touched', () => {
    const s: Snapshot = { ...base, draftJobs: [draft, { id: 'D3', kind: 'task', plantingIds: ['pl'], productId: 'prod' }], doseChecks: [{ jobId: 'NOPE', target: null, dose: dec('0.1'), unit: 'l/str' }] };
    expect(regBlocks(s).map((o) => o.values.job_id)).toEqual(['D1']);
  });
});

describe('a rule with no ruleStatus entry shows its inputs, never nothing', () => {
  const hours = [{ time: '2026-11-20T10:00:00Z', day: '2026-11-20', tempC: 8, rhPct: 60, windKmh: 6, gustKmh: 9, rainMm: 0, cloudOktas: 1, leafWet: false }];
  const stockFacts = { lots: [{ productId: 'prod', qty: known(dec('2')), unit: 'L', expiry: undefined }], planned: [], labelDose: {}, lowFactor: known(dec('2')), expiringDays: 30 };
  const s: Snapshot = { ...base, parcelsForInfo: ['p'], weather: { hours: { p: hours }, sun: {}, rainDaily: {} }, stock: stockFacts };
  const infoOf = (st: Snapshot, rule: string) => runRules(st).filter((o) => o.rule_id === rule);
  it.each([['FROST', 'frost_inputs'], ['SPRAY-WIN', 'spray_window_inputs'], ['STOCK', 'stock_inputs']])('%s with no status: one info line, not signed off, no alert, no notification', (rule, category) => {
    const o = infoOf(s, rule);
    expect(o.map((x) => [x.kind, x.category, x.notify, x.severity])).toEqual([['info', category, false, undefined]]);
    expect(o[0].values.badge).toBe('not_signed_off');
  });
  it('escape attempt: any status other than «signed» (a stray string) also only shows inputs', () => {
    const odd = { ...s, ruleStatus: { FROST: 'maybe', 'SPRAY-WIN': '', STOCK: 'SIGNED' } } as unknown as Snapshot;
    for (const rule of ['FROST', 'SPRAY-WIN', 'STOCK']) expect(infoOf(odd, rule).every((x) => x.kind === 'info')).toBe(true);
    for (const rule of ['FROST', 'SPRAY-WIN', 'STOCK']) expect(infoOf(odd, rule)).toHaveLength(1);
  });
  it('signed: the info line is gone (the real rule speaks instead)', () => {
    const signed = { ...s, ruleStatus: { FROST: 'signed', 'SPRAY-WIN': 'signed', STOCK: 'signed' } } as const;
    for (const c of ['frost_inputs', 'spray_window_inputs', 'stock_inputs']) expect(runRules(signed).some((x) => x.category === c)).toBe(false);
  });
});

describe('the farm day is the Athens day', () => {
  it('SALT: a sample dated «today» in Athens (00:30 Athens = 22:30Z the day before) is readable, not «in the future»', () => {
    const r = salinityReading({ parcelId: 'P1', sampledOn: '2026-12-01', waterEcDsM: 1.2, coastalWell: false }, '2026-11-30T22:30:00Z', 12);
    expect(r).toBeDefined();
    expect(r?.waterClass).toBe('slight_moderate');
  });
  it('SALT escape attempt: a sample dated tomorrow in Athens is still unknown; an unreadable now is unknown', () => {
    expect(salinityReading({ parcelId: 'P1', sampledOn: '2026-12-02', waterEcDsM: 1.2, coastalWell: false }, '2026-11-30T22:30:00Z', 12)).toBeUndefined();
    expect(salinityReading({ parcelId: 'P1', sampledOn: '2026-12-01', waterEcDsM: 1.2, coastalWell: false }, 'garbage', 12)).toBeUndefined();
  });
  const empty = { cropId: 'x', cratesPerWeek: 1, multipliers: [] };
  it('supplyTable: Monday 00:30 Athens (Sunday 22:30Z) is in the Monday week, not the previous one', () => {
    expect(supplyTable('2026-11-15T22:30:00Z', 1, [], empty)[0].week).toBe('2026-11-16');
  });
  it('supplyTable: a plain calendar date and an offset instant keep their own day', () => {
    expect(supplyTable('2026-11-16', 1, [], empty)[0].week).toBe('2026-11-16');
    expect(supplyTable('2026-11-16T00:30:00+02:00', 1, [], empty)[0].week).toBe('2026-11-16');
    expect(supplyTable('2026-11-15T21:59:00Z', 1, [], empty)[0].week).toBe('2026-11-09'); // 23:59 Athens Sunday: still the old week
  });
});
