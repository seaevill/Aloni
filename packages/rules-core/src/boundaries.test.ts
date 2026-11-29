import { describe, expect, it } from 'vitest';
import { addDecimal, deltaT, fingerprint, harvestForecast, known, makeDose, parseDecimal, parseMaxApps, parsePhiDays, parseReiHours, reiEnd, requireSignOff, runRules, summariseDays, type Decimal, type Hour, type LabelUse, type Snapshot, type SprayParams, type Sun, type UseFact } from './index';
import { registrationDose } from './registrationDose';
import { stockHits, type StockFacts } from './stock';

// Boundary tests for the survivors of the 2026-11-28 mutation run (ev-15). They lock today's behaviour; the code does not change.
// All data is fictional TEST data. Where the code reads a threshold, the test builds its edge from the threshold it is given (or from the function
// under test), so a [SET] placeholder is never locked to a copied number. The 2 oktas of the inversion test is the one constant that lives in the code itself.
const d = (s: string): Decimal => { const r = parseDecimal(s); if (!r.known) throw new Error(s); return r.value; };

describe('D06 addDecimal: operands of different scale are both rescaled', () => {
  it.each([['1.5', '0.25', '1.75'], ['0.25', '1.5', '1.75'], ['2', '0.125', '2.125'], ['0.125', '2', '2.125'], ['0.1', '0.25', '0.35'], ['0.5', '0.5', '1']])('%s + %s = %s', (a, b, sum) => expect(addDecimal(d(a), d(b))).toBe(sum));
  it('two shelf lots of different scale are summed exactly (the sum decides «enough»)', () => {
    const lot = (qty: string) => ({ productId: 'P', qty: parseDecimal(qty), unit: 'L', expiry: undefined });
    const f: StockFacts = { lots: [lot('1.5'), lot('0.25')], planned: [{ id: 'j', productId: 'P', areaStr: parseDecimal('1'), dosePerStr: parseDecimal('1.75'), doseUnit: 'L' }], labelDose: {}, lowFactor: known(d('1')), expiringDays: 0 };
    expect(stockHits(f, '2026-11-16T04:40:00Z')).toEqual([]); // 1.5 + 0.25 is exactly the 1.75 needed
  });
});

describe('STOCK thresholds: equality sits on the safe side, an unknown factor judges nothing', () => {
  const NOW = '2026-11-16T04:40:00Z';
  const facts = (qty: string, factor: Parameters<typeof known<Decimal>>[0] | undefined): StockFacts => ({
    lots: [{ productId: 'P', qty: parseDecimal(qty), unit: 'L', expiry: undefined }],
    planned: [{ id: 'j', productId: 'P', areaStr: parseDecimal('1.5'), dosePerStr: parseDecimal('0.06'), doseUnit: 'L' }], labelDose: {},
    lowFactor: factor === undefined ? { known: false, reason: 'missing' } : known(factor), expiringDays: 0,
  });
  it('K04: exactly the need is enough (no «insufficient»); a hair less is a block', () => {
    expect(stockHits(facts('0.09', d('1')), NOW)).toEqual([]); // factor 1: threshold = need, the shelf holds exactly that
    expect(stockHits(facts('0.089', d('1')), NOW).map((h) => h.category)).toEqual(['stock_insufficient']);
  });
  it('K05: exactly the low threshold is not «low»; a hair under it is', () => {
    expect(stockHits(facts('0.18', d('2')), NOW)).toEqual([]);
    expect(stockHits(facts('0.179', d('2')), NOW).map((h) => h.category)).toEqual(['stock_low']);
  });
  it('K08: an unknown low factor gives no hit at all, even when the shelf is short (it cannot be judged)', () => {
    expect(stockHits(facts('0.01', undefined), NOW)).toEqual([]);
  });
});

describe('W09 reiEnd: a whole-day wait from midnight lands on 00:00:00 of the next day, never on «24:00:00»', () => {
  it.each([['2026-11-18T00:00:00Z', 24, '2026-11-19T00:00:00Z'], ['2026-11-18T00:00:00Z', 48, '2026-11-20T00:00:00Z'], ['2026-11-18T23:00:00Z', 1, '2026-11-19T00:00:00Z'], ['2026-12-31T00:00:00Z', 24, '2027-01-01T00:00:00Z']])('%s + %s h = %s', (at, h, end) => {
    expect(reiEnd(at, known(h as never))).toEqual({ known: true, value: end });
  });
});

describe('E06 REI: once re-entry has passed there is no REI alert (but at the very second it is still on)', () => {
  const use = (): UseFact => {
    const u: LabelUse = { scope: '', dose: makeDose(known('single'), known('l/str'), parseDecimal('1'), parseDecimal('')), phiDays: parsePhiDays('7'), reiHours: parseReiHours('24'), maxApps: parseMaxApps('3') };
    return { productId: 'prod', cropId: 'crop', signed: requireSignOff(u, { by: 'test', on: '2026-11-01', fingerprint: fingerprint(u) }) };
  };
  const at = (asOf: string): Snapshot => ({ asOf, plantings: [{ id: 'pl', parcelId: 'p', cropId: 'crop' }], uses: [use()], tasks: [], ruleStatus: {}, parcelsForInfo: [], draftJobs: [], products: [],
    jobs: [{ id: 'j', kind: 'spray', status: 'done', plantingIds: ['pl'], productId: 'prod', startedAt: '2026-11-18T08:00:00Z', endedAt: '2026-11-18T09:00:00Z' }] });
  const reiAlerts = (asOf: string) => runRules(at(asOf)).filter((o) => o.rule_id === 'REI');
  it('re-entry is the spray end + 24 h: on at the end second, gone one second later', () => {
    expect(reiAlerts('2026-11-19T09:00:00Z').map((o) => o.values.reentry_at)).toEqual(['2026-11-19T09:00:00Z']);
    expect(reiAlerts('2026-11-19T09:00:01Z')).toEqual([]);
  });
  it('a long-past re-entry stays silent', () => expect(reiAlerts('2026-12-20T09:00:00Z')).toEqual([]));
});

describe('G04 / G07 dose check: an ambiguous label or an empty draft never clears', () => {
  const label = (target: string | null = null): UseFact => {
    const u: LabelUse = { scope: '', dose: makeDose(known('single'), known('ml/str'), parseDecimal('0,025'), parseDecimal('')), phiDays: parsePhiDays('7'), reiHours: parseReiHours('24'), maxApps: parseMaxApps('3') };
    return { productId: 'prod', cropId: 'crop', target, signed: requireSignOff(u, { by: 'test', on: '2026-11-01', fingerprint: fingerprint(u) }) };
  };
  const draft = (plantingIds: string[], uses: UseFact[]): Snapshot => ({ asOf: '2026-11-20T00:00:00Z', plantings: [{ id: 'pl', parcelId: 'p', cropId: 'crop' }], uses, tasks: [], ruleStatus: {}, parcelsForInfo: [], products: [], jobs: [],
    draftJobs: [{ id: 'dj', kind: 'spray', plantingIds, productId: 'prod' }] });
  const check = { jobId: 'dj', target: null, dose: d('0.025'), unit: 'ml/str' as const };
  const run = (s: Snapshot) => registrationDose(s, [check]);
  it('control: one signed label row and the dose on it is in range, with no block', () => {
    const out = run(draft(['pl'], [label()]));
    expect(out).toHaveLength(1);
    expect(out[0].values.dose_in_range).toEqual({ dj: true });
  });
  it('G04: two label rows for the same product, crop and target are ambiguous: dose_check_unknown, even though both match the dose', () => {
    const out = run(draft(['pl'], [label(), label()]));
    expect(out[0].values.dose_in_range).toEqual({ dj: null });
    expect(out.slice(1).map((o) => [o.kind, o.category, o.vetoes[0]?.reason])).toEqual([['block', 'dose_check_unknown', 'dose_unknown']]);
  });
  it('G07: a draft with no plantings has nothing to compare, so it is blocked as unknown, never «in range»', () => {
    const out = run(draft([], [label()]));
    expect(out[0].values.dose_in_range).toEqual({ dj: null });
    expect(out.slice(1).map((o) => [o.kind, o.category])).toEqual([['block', 'dose_check_unknown']]);
  });
});

describe('SPRAY-WIN limits: the edge itself is built from the thresholds given', () => {
  const P: SprayParams = { windMin: 3, windMax: 10, gustMax: 20, dryBeforeH: 1, rainLookaheadH: 3, rainMaxMm: 0.2, deltaTMin: 2, deltaTMax: 8, tempMax: 28, inversionAfterSunriseH: 2 };
  const sun: Record<string, Sun> = { '2026-11-18': { sunrise: '2026-11-18T05:10:00Z', sunset: '2026-11-18T15:07:00Z' } };
  const BASE: Hour = { time: '', day: '2026-11-18', tempC: 14, rhPct: 55, windKmh: 6, gustKmh: 12, rainMm: 0, cloudOktas: 4, leafWet: false };
  const series = (hours: number[], edit: (h: Hour, i: number) => Hour = (h) => h): Hour[] => hours.map((h, i) => edit({ ...BASE, time: `2026-11-18T${String(h).padStart(2, '0')}:00:00Z` }, i));
  const noon = (edit: (h: Hour) => Hour) => series([10, 11, 12, 13, 14, 15], (h, i) => (i === 2 ? edit(h) : h)); // index 2 = 12:00, a daytime hour
  const why = (edit: (h: Hour) => Hour, p: SprayParams = P) => hourWhy(noon(edit), 2, p);
  const hourWhy = (hs: Hour[], i: number, p: SprayParams) => summariseDaysAt(hs, i, p);
  function summariseDaysAt(hs: Hour[], i: number, p: SprayParams) { const one = hs.map((h, k) => (k === i ? h : { ...h, day: 'other' })); return summariseDays(one, p, sun).find((x) => x.day === '2026-11-18')!.reasons; }

  it('S02: wind exactly at the maximum is allowed, a hair above is not; exactly at the minimum is allowed, a hair below is not', () => {
    expect(why((h) => ({ ...h, windKmh: P.windMax }))).toEqual([]);
    expect(why((h) => ({ ...h, windKmh: P.windMax + 0.1 }))).toEqual(['wind_above_max']);
    expect(why((h) => ({ ...h, windKmh: P.windMin }))).toEqual([]);
    expect(why((h) => ({ ...h, windKmh: P.windMin - 0.1 }))).toContain('wind_below_min');
  });
  it('gust: one hair below the limit passes, the limit itself blocks', () => {
    expect(why((h) => ({ ...h, gustKmh: P.gustMax - 0.1 }))).toEqual([]);
    expect(why((h) => ({ ...h, gustKmh: P.gustMax }))).toEqual(['gust_above_max']);
  });
  it('S05: rain summed over the look-ahead exactly at the maximum is allowed, a hair above is not', () => {
    expect(why((h) => ({ ...h, rainMm: P.rainMaxMm }))).toEqual([]);
    expect(why((h) => ({ ...h, rainMm: P.rainMaxMm + 0.05 }))).toEqual(['rain_expected']);
  });
  it('temperature exactly at the maximum is allowed, a hair above is not', () => {
    const at = (t: number) => (h: Hour): Hour => ({ ...h, tempC: t, rhPct: 40 });
    const dt = deltaT(P.tempMax, 40);
    const wide = { ...P, deltaTMin: dt - 1, deltaTMax: dt + 1 }; // keep Delta-T out of the way: only the temperature is tested
    expect(why(at(P.tempMax), wide)).toEqual([]);
    expect(why(at(P.tempMax + 0.1), { ...wide, deltaTMax: dt + 5, deltaTMin: dt - 5 })).toEqual(['temp_above_max']);
  });
  it('S06: Delta-T exactly on either limit is allowed, a hair outside either is not', () => {
    const dt = deltaT(BASE.tempC, BASE.rhPct);
    expect(why((h) => h, { ...P, deltaTMin: dt, deltaTMax: dt })).toEqual([]);
    expect(why((h) => h, { ...P, deltaTMin: dt + 1e-6, deltaTMax: dt + 1 })).toEqual(['delta_t_out_of_range']);
    expect(why((h) => h, { ...P, deltaTMin: dt - 1, deltaTMax: dt - 1e-6 })).toEqual(['delta_t_out_of_range']);
  });
  it('S08: a calm evening after sunset is an inversion at 2 oktas (still clear) and not at 3', () => {
    const evening = (oktas: number) => series([14, 15, 16, 17, 18, 19], (h) => ({ ...h, windKmh: P.windMin - 1, cloudOktas: oktas }));
    expect(hourWhy(evening(2), 2, P)).toContain('inversion');
    expect(hourWhy(evening(3), 2, P)).not.toContain('inversion');
  });
  it('the morning inversion lasts to sunrise + the given hours and no longer', () => {
    const morning = series([6, 7, 8, 9, 10, 11], (h) => ({ ...h, windKmh: P.windMin - 1, cloudOktas: 0 }));
    expect(hourWhy(morning, 1, P)).toContain('inversion'); // 07:00 is before sunrise 05:10 + 2 h
    expect(hourWhy(morning, 2, P)).not.toContain('inversion'); // 08:00 is after it
  });
});

describe('F04 harvestForecast: a reversed harvest range is unknown, not zero crates', () => {
  const p = { id: 'rev', cropId: 'spinach', harvestFrom: '2026-11-20', harvestTo: '2026-11-18', estimatedCrates: 100, loggedCrates: 0, wait: 'clear' as const };
  it('goes to unknownIds and adds nothing', () => {
    expect(harvestForecast('2026-11-16', [p])).toMatchObject({ crates7: 0, crates28: 0, crops: [], unknownIds: ['rev'] });
  });
  it('a one-day range (from = to) is valid', () => {
    expect(harvestForecast('2026-11-16', [{ ...p, harvestFrom: '2026-11-18', harvestTo: '2026-11-18' }])).toMatchObject({ crates7: 100, unknownIds: [] });
  });
});
