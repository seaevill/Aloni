import { describe, expect, it } from 'vitest';
import { fingerprint, known, makeDose, parseDecimal, parseMaxApps, parsePhiDays, parseReiHours, requireSignOff, runRules, type LabelUse, type Output, type Snapshot, type UseFact } from '../src/index';
import type { HarvestGuardFact } from '../src/harvestGuard';

// Boundary tests for PHI-GUARD. They lock today's behaviour (the code does not change). All data is fictional TEST data, not label data:
// the PHI of 2 days below exists only so the instants can be computed.
const PHI_DAYS = 2;
const SPRAY_END = '2026-11-08T09:00:00Z'; // PHI ends exactly 2026-11-10T09:00:00Z
const PHI_END = '2026-11-10T09:00:00Z';

function use(productId = 'prod-a', cropId = 'spinach'): UseFact {
  const label: LabelUse = { scope: '', dose: makeDose(known('single'), known('l/str'), parseDecimal('1'), parseDecimal('')), phiDays: parsePhiDays(String(PHI_DAYS)), reiHours: parseReiHours('24'), maxApps: parseMaxApps('3') };
  return { productId, cropId, signed: requireSignOff(label, { by: 'test', on: '2026-11-01', fingerprint: fingerprint(label) }) };
}

const fact = (over: Partial<HarvestGuardFact> = {}): HarvestGuardFact => ({
  plantingId: 'pl-1', status: 'harvesting', harvestFrom: '2026-11-05', harvestTo: '2026-11-20', estimatedCrates: 10, loggedCrates: [4], scoutingCondition: true, ...over,
});

function snap(asOf: string, over: { facts?: HarvestGuardFact[]; uses?: UseFact[]; sprayEnd?: string | undefined } = {}): Snapshot {
  return {
    asOf, parcelsForInfo: ['pa-1'], tasks: [], draftJobs: [], products: [],
    plantings: [{ id: 'pl-1', parcelId: 'pa-1', cropId: 'spinach' }],
    jobs: [{ id: 'j-1', kind: 'spray', status: 'done', plantingIds: ['pl-1'], productId: 'prod-a', startedAt: '2026-11-08T08:00:00Z', endedAt: 'sprayEnd' in over ? over.sprayEnd : SPRAY_END }],
    uses: over.uses ?? [use()],
    ruleStatus: { 'PHI-GUARD': 'signed' },
    harvestGuard: over.facts ?? [fact()],
  };
}

const guard = (s: Snapshot): Output[] => runRules(s).filter((o) => o.rule_id === 'PHI-GUARD');
const kinds = (s: Snapshot): string[] => guard(s).map((o) => `${o.kind}:${o.category}`);
const BLOCK = ['block:harvest_spray_conflict'];
const ALERT = ['alert:harvest_and_scout'];
const OPEN_DAY = '2026-11-10T10:00:00Z'; // inside the window and PHI over (Athens 12:00)

describe('PHI-GUARD boundaries (locks current behaviour)', () => {
  it('baseline: window open, PHI over, scouting true -> alert + recommendation', () => {
    expect(kinds(snap(OPEN_DAY))).toEqual([...ALERT, 'recommendation:harvest_and_scout']);
  });

  it('H01 window open but ONLY the PHI still running -> block, never an alert', () => {
    const out = guard(snap('2026-11-10T08:00:00Z'));
    expect(out.map((o) => o.kind)).toEqual(['block']);
    expect(out[0].vetoes.map((v) => v.vetoed)).toEqual(['spray']);
  });

  it('H01 PHI end is exclusive: at the exact end second still blocked, one second later alert', () => {
    expect(kinds(snap(PHI_END))).toEqual(BLOCK);
    expect(kinds(snap('2026-11-10T09:00:01Z'))).toEqual([...ALERT, 'recommendation:harvest_and_scout']);
  });

  it('H01 no end time on the spray -> block even with everything else fine (never invented)', () => {
    expect(kinds(snap(OPEN_DAY, { sprayEnd: undefined }))).toEqual(BLOCK);
  });

  it('H02 harvestTo before harvestFrom -> block on every day', () => {
    for (const asOf of ['2026-11-08T10:00:00Z', '2026-11-10T10:00:00Z', '2026-11-12T10:00:00Z']) {
      expect(kinds(snap(asOf, { facts: [fact({ harvestFrom: '2026-11-12', harvestTo: '2026-11-08' })] }))).toEqual(BLOCK);
    }
  });

  it('H02 one-day window (from = to) is open only on that day', () => {
    const f = [fact({ harvestFrom: '2026-11-10', harvestTo: '2026-11-10' })];
    expect(kinds(snap(OPEN_DAY, { facts: f }))).toEqual([...ALERT, 'recommendation:harvest_and_scout']);
    expect(kinds(snap('2026-11-11T10:00:00Z', { facts: f }))).toEqual(BLOCK);
  });

  it('H03 two label rows for the same product and crop -> block (the first row must not decide)', () => {
    expect(kinds(snap(OPEN_DAY, { uses: [use(), use()] }))).toEqual(BLOCK);
  });

  it('H03 a label row for another crop of the same product does not count as a second row', () => {
    expect(kinds(snap(OPEN_DAY, { uses: [use(), use('prod-a', 'parsley')] }))).toEqual([...ALERT, 'recommendation:harvest_and_scout']);
  });

  it('H03 no label row at all -> block', () => {
    expect(kinds(snap(OPEN_DAY, { uses: [] }))).toEqual(BLOCK);
  });

  it('H04 scoutingCondition false or missing -> block', () => {
    expect(kinds(snap(OPEN_DAY, { facts: [fact({ scoutingCondition: false })] }))).toEqual(BLOCK);
    const { scoutingCondition: _omit, ...without } = fact();
    expect(kinds(snap(OPEN_DAY, { facts: [without] }))).toEqual(BLOCK);
  });

  it('H05 first and last day of the window are open (Athens calendar day), the days around are blocked', () => {
    const early = { sprayEnd: '2026-11-01T09:00:00Z' }; // PHI over long before the window, so only the window decides
    const open = [...ALERT, 'recommendation:harvest_and_scout'];
    expect(kinds(snap('2026-11-04T21:59:59Z', early))).toEqual(BLOCK); // Athens 2026-11-04 23:59:59
    expect(kinds(snap('2026-11-04T22:00:00Z', early))).toEqual(open); // Athens 2026-11-05 00:00:00
    expect(kinds(snap('2026-11-20T21:59:59Z', early))).toEqual(open); // Athens 2026-11-20 23:59:59
    expect(kinds(snap('2026-11-20T22:00:00Z', early))).toEqual(BLOCK); // Athens 2026-11-21 00:00:00
  });

  it('H05 invalid or missing window dates -> block', () => {
    for (const w of [{ harvestFrom: '2026-02-30' }, { harvestTo: 'not-a-date' }, { harvestFrom: undefined }, { harvestTo: undefined }]) {
      expect(kinds(snap(OPEN_DAY, { facts: [fact(w)] }))).toEqual(BLOCK);
    }
  });

  it('H06 nothing left to harvest (logged = estimate) -> alert only, no recommendation', () => {
    expect(kinds(snap(OPEN_DAY, { facts: [fact({ loggedCrates: [6, 4] })] }))).toEqual(ALERT);
  });

  it('H06 logged above the estimate -> alert only; zero remaining is never shown as a recommendation', () => {
    expect(kinds(snap(OPEN_DAY, { facts: [fact({ loggedCrates: [12] })] }))).toEqual(ALERT);
  });

  it('H06 one crate left -> recommendation says remaining 1 and the window ends on harvestTo', () => {
    const rec = guard(snap(OPEN_DAY, { facts: [fact({ loggedCrates: [9] })] })).find((o) => o.kind === 'recommendation');
    expect(rec?.values).toMatchObject({ est_crates: 10, logged_crates: 9, remaining_est_crates: 1 });
    expect(rec?.window).toEqual({ start: '2026-11-10', end: '2026-11-20' });
  });

  it('H07 unusable crate numbers -> alert only, never a recommendation', () => {
    for (const w of [{ estimatedCrates: undefined }, { estimatedCrates: -1 }, { estimatedCrates: 2.5 }, { loggedCrates: undefined }, { loggedCrates: [1, -1] }, { loggedCrates: [1.5] }]) {
      expect(kinds(snap(OPEN_DAY, { facts: [fact(w)] }))).toEqual(ALERT);
    }
  });

  it('a status other than harvesting/ready gives no output at all', () => {
    expect(guard(snap(OPEN_DAY, { facts: [fact({ status: 'growing' })] }))).toEqual([]);
  });

  it('escape attempt: an unsigned rule never blocks or alerts, whatever the window says', () => {
    const s = { ...snap(OPEN_DAY), ruleStatus: { 'PHI-GUARD': 'unsigned' as const } };
    expect(kinds(s)).toEqual(['info:harvest_guard_inputs']);
    expect(guard(s)[0].notify).toBe(false);
  });
});
