import { describe, expect, it } from 'vitest';
import { runRules, type Output, type Snapshot } from '../src/index';
import type { SowingParcel } from '../src/sowingWindow';

// SOW: a parcel with no recorded history is never recommended (info only), and past days count only MEASURED rain rows.
// All data is fictional TEST data. The numbers below are test inputs, not agronomic thresholds.
const ASOF = '2026-11-20T08:00:00Z'; // Athens day 2026-11-20
const rainRow = (date: string, mm: number, forecast: boolean) => ({ date, mm, forecast });
const dryFuture = [rainRow('2026-11-20', 0, true), rainRow('2026-11-21', 0, true)];

function snap(parcel: Partial<SowingParcel>): Snapshot {
  return {
    asOf: ASOF, parcelsForInfo: [], tasks: [], draftJobs: [], products: [], plantings: [], jobs: [], uses: [],
    ruleStatus: { SOW: 'signed' },
    sowing: {
      cropId: 'spinach', cropFamily: 'Amaranthaceae', area: '1', sameFamilyYears: 3, diseaseYears: 3, rainDays: 2, maxRain: 10, minSoil: 2, maxSoil: 30,
      yieldKgPerArea: 1000, crateKg: 8, wastePercent: 10,
      parcels: [{ id: 'P9', freeArea: '5', soil: 12, history: [{ family: 'Asteraceae', date: '2025-05' }], diseaseHistory: [], flags: [], rain: [], ...parcel }],
    },
  };
}
const sow = (s: Snapshot): Output[] => runRules(s).filter((o) => o.rule_id === 'SOW');
const recommended = (s: Snapshot) => sow(s).some((o) => o.kind === 'recommendation');
const rejectedOf = (s: Snapshot) => sow(s).flatMap((o) => Object.entries((o.values.rejected ?? {}) as Record<string, string[]>));

describe('SOW needs a recorded history (BUG-5)', () => {
  const rain = [rainRow('2026-11-19', 0, false), ...dryFuture];
  it('control: with one recorded history row and dry measured rain the parcel is recommended', () => {
    expect(recommended(snap({ rain }))).toBe(true);
  });
  it('an empty history gives info only, never a recommendation, and says why', () => {
    const s = snap({ rain, history: [] });
    expect(recommended(s)).toBe(false);
    expect(sow(s).map((o) => `${o.kind}:${o.category}`)).toEqual(['info:sowing_unavailable']);
    expect(rejectedOf(s)).toEqual([['P9', ['no_history']]]);
  });
  it('escape attempt: disease history or flags of another family do not stand in for a missing crop history', () => {
    const s = snap({ rain, history: [], diseaseHistory: [{ family: 'Asteraceae', date: '2025-05' }], flags: [{ family: 'Asteraceae', source: 'scout' }] });
    expect(recommended(s)).toBe(false);
  });
  it('only the parcel without history is rejected; another parcel with history still gets its recommendation', () => {
    const s = snap({ rain });
    const base = s.sowing!.parcels[0]!;
    const two: Snapshot = { ...s, sowing: { ...s.sowing!, parcels: [base, { ...base, id: 'P8', history: [] }] } };
    expect(sow(two).filter((o) => o.kind === 'recommendation').flatMap((o) => o.parcel_ids)).toEqual(['P9']);
    expect(rejectedOf(two)).toEqual([['P8', ['no_history']]]);
  });
});

describe('SOW rain: past days use measured rows only; two rows for one day are unknown (BUG-11)', () => {
  it('a stale 0 mm forecast row for a past day does not override the measured 30 mm', () => {
    const s = snap({ rain: [rainRow('2026-11-19', 30, false), rainRow('2026-11-19', 0, true), ...dryFuture] });
    expect(recommended(s)).toBe(false);
  });
  it('the same rows in the other order give the same answer', () => {
    const s = snap({ rain: [rainRow('2026-11-19', 0, true), rainRow('2026-11-19', 30, false), ...dryFuture] });
    expect(recommended(s)).toBe(false);
  });
  it('a past day known only from a forecast row is unknown, so there is no verified rain window', () => {
    const s = snap({ rain: [rainRow('2026-11-19', 0, true), ...dryFuture] });
    expect(recommended(s)).toBe(false);
    expect(rejectedOf(s)).toEqual([['P9', ['no_verified_rain_window']]]);
  });
  it('two measured rows for the same past day are unknown even when they agree', () => {
    const s = snap({ rain: [rainRow('2026-11-19', 0, false), rainRow('2026-11-19', 0, false), ...dryFuture] });
    expect(recommended(s)).toBe(false);
  });
  it('two forecast rows for the same future day are unknown', () => {
    const s = snap({ rain: [rainRow('2026-11-19', 0, false), ...dryFuture, rainRow('2026-11-21', 0, true)] });
    const window = sow(s).find((o) => o.kind === 'recommendation')?.window;
    expect(window).toEqual({ start: '2026-11-20', end: '2026-11-20' });
  });
});
