import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { fingerprint, known, makeDose, parseDecimal, parseMaxApps, parsePhiDays, parseReiHours, requireSignOff, runRules, type DoseUnit, type Hour, type LabelUse, type Sun, type Output, type Snapshot, type UseFact, type FrostParcel, type Topo } from '../src/index';

// The golden cases (Demo farm, `fixtures/golden/`): each JSON file is one case. A case is either LANDED (its rule is built: it must pass) or PENDING
// (its rule is not built yet: skipped, with the reason). Every file must be in exactly one list, so a new case cannot be forgotten, and a landed case can
// never be skipped. `synthetic_inputs` and the test-only max applications are test data, never label data.
type J = Record<string, any>;
const DIR = new URL('../fixtures/golden/', import.meta.url);
const cases: J[] = readdirSync(DIR).filter((f) => f.endsWith('.json')).sort().map((f) => JSON.parse(readFileSync(new URL(f, DIR), 'utf8')) as J);
export const LANDED = ['R04-sow-spinach-south-plain', 'A03-phi-guard-harvesting-spinach', 'R02-harvest-not-spray', 'NEG-P0-1-dose-never-rounded', 'A05-gap-spinach', 'NEG-P0-2-phi-lot-not-supply', 'A06-stock-low-mandipropamid', 'A07-stock-expired-acetamiprid', 'A08-stock-expiring-spinosad', 'A01-frost-low-plain', 'A04-phi-parsley-geraneia', 'A09-front-closes-spray-windows', 'NEG-PHI-no-end-time-blocks', 'NEG-PHI-no-label-row-blocks', 'NEG-REG-exclude-unregistered-beds', 'NEG-ROT-unknown-group', 'NEG-unsigned-rule-info-only', 'R05-frost-cover-herbs', 'REI-after-r01-spray', 'A10-salt-pachi-well', 'R06-chicory-harvest-after-thaw', 'NEG-FROST-thaw-during-phi'];

const SOW_NEG = 'NEG-P0-3-sow-not-on-flagged-parcels';
const ISO = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:[+-]\d{2}:\d{2}|Z)$/;
const ms = (v: unknown): unknown => (typeof v === 'string' && ISO.test(v) ? Date.parse(v) : v); // times compare as instants, whatever their offset
const utc = (iso: string) => new Date(Date.parse(iso)).toISOString().replace(/\.\d{3}Z$/, 'Z');
const UNIT: Record<string, DoseUnit> = { 'L/στρ': 'l/str', 'kg/στρ': 'kg/str', 'ml/στρ': 'ml/str', 'g/στρ': 'g/str' };

/** Hourly forecast, sun times and thresholds of a case (Athens in November = +02:00). */
function weatherOf(c: J): Pick<Snapshot, 'weather' | 'sprayParams'> {
  const syn: J = c.synthetic_inputs ?? {};
  if (!syn.weather_hourly) return {};
  const v = (k: string) => (c.rule_state.params[k]?.value as number);
  const hours: Record<string, Hour[]> = {};
  for (const [p, list] of Object.entries(syn.weather_hourly as J)) hours[p] = (list as J[]).map((h) => ({ time: utc(h.time), day: String(h.time).slice(0, 10), tempC: h.temp_c, rhPct: h.rh_pct, windKmh: h.wind_kmh, gustKmh: h.gust_kmh, rainMm: h.rain_mm, cloudOktas: h.cloud_oktas, leafWet: h.leafwet_est }));
  const sun: Record<string, Sun> = {};
  for (const [d, t] of Object.entries((syn.sun ?? {}) as J)) sun[d] = { sunrise: utc(`${d}T${t.sunrise}:00+02:00`), sunset: utc(`${d}T${t.sunset}:00+02:00`) };
  const rainDaily: Record<string, Record<string, number>> = {};
  for (const [p, rows] of Object.entries((c.inputs.weather_daily ?? {}) as J)) rainDaily[p] = Object.fromEntries((rows as J[]).map((r) => [r.date, r.rain_mm]));
  return { weather: { hours, sun, rainDaily }, sprayParams: { windMin: v('wind_min_kmh'), windMax: v('wind_max_kmh'), gustMax: v('gust_max_kmh'), dryBeforeH: v('dry_before_h'), rainLookaheadH: v('rain_lookahead_h'), rainMaxMm: v('rain_max_mm'), deltaTMin: v('delta_t_min'), deltaTMax: v('delta_t_max'), tempMax: v('temp_max_c'), inversionAfterSunriseH: v('inversion_after_sunrise_h') } };
}

/** Frost thresholds, nights and topo classes of a case. The crop lists are TEST-ONLY (the case text names them); the real ones are [SET] by the agronomist. */
function frostOf(c: J): Pick<Snapshot, 'frost'> {
  const syn: J = c.synthetic_inputs ?? {};
  if (c.rule_id !== 'FROST' || !syn.topo_class || !syn.night_cloud_oktas) return {};
  const v = (k: string) => (c.rule_state.params[k]?.value as number);
  const off = c.rule_state.params.cold_pool_offset_c.value as Record<Topo, number>;
  const parcels: Record<string, FrostParcel> = {};
  for (const [pid, rows] of Object.entries((c.inputs.weather_daily ?? {}) as J)) {
    const elevationM = ((c.inputs.parcels as J[]).find((p) => p.id === pid) as J).elevation_m as number;
    const nights = Object.entries(syn.night_cloud_oktas as J).map(([night, cloud]) => {
      const [from, to] = night.split('/'); const row = (rows as J[]).find((r) => r.date === to) as J;
      return { night, from, to, tminC: row.tmin as number, windKmh: row.wind_kmh as number, cloudOktas: cloud as number };
    });
    parcels[pid] = { elevationM, topo: syn.topo_class[pid] as Topo, nights };
  }
  return { frost: { parcels, tenderCrops: ['coriander', 'dill'], guardCrops: ['spinach', 'chicory', 'endive'], coversOnHand: !!syn.covers_on_hand,
    ...(c.rule_state.params.thaw_rule ? { thaw: {
      firstLocalHour: 6, minLeafTempC: 0, // Explicit test-only values in the R06 thaw_rule fixture.
      hoursByParcel: Object.fromEntries(Object.entries(syn.weather_hourly as J).map(([id, list]) => [id, (list as J[]).map((h) => ({
        at: utc(h.time), localDay: String(h.time).slice(0, 10), localHour: Number(String(h.time).slice(11, 13)), tempC: h.temp_c,
      }))])),
      harvestFromByPlanting: Object.fromEntries((c.inputs.plantings as J[]).map((p) => [p.id, p.harvest_from])),
    } } : {}),
    params: { tminMaxC: v('tmin_2m_max_c'), windMaxKmh: v('wind_max_kmh'), cloudMaxOktas: v('cloud_max_oktas'), elevationMaxM: v('elevation_max_m'), offsetC: { plain: off.plain, slope: off.slope, coastal: off.coastal }, leafBelowAirC: c.rule_state.params.leaf_below_air_c.value, coverGainC: [1, 2] /* EST, test-only */ } } };
}

/** Shelf, the next planned uses and the thresholds of a STOCK case. */
function stockOf(c: J): Pick<Snapshot, 'stock'> {
  if (c.rule_id !== 'STOCK') return {};
  const syn: J = c.synthetic_inputs ?? {};
  const labelDose: Record<string, string> = {};
  for (const l of (c.inputs.label_uses ?? []) as J[]) if (!(l.product_id in labelDose)) labelDose[l.product_id] = l.dose_min_per_str as string;
  const planned = [...(c.inputs.planned_jobs ?? []), ...(syn.planned_jobs ?? [])] as J[];
  return { stock: {
    lots: ((c.inputs.stock ?? []) as J[]).map((l) => ({ productId: l.product_id, qty: parseDecimal(l.qty), unit: l.unit, expiry: l.expiry ?? undefined })),
    planned: planned.map((j) => ({ id: j.id, productId: j.product_id, areaStr: parseDecimal(j.area_str), dosePerStr: parseDecimal(j.dose_per_str), doseUnit: String(((c.inputs.products as J[]).find((p) => p.id === j.product_id) as J).unit) })),
    labelDose, lowFactor: parseDecimal(c.rule_state.params.low_factor.value as string), expiringDays: c.rule_state.params.expiring_days.value as number } };
}

function salinityOf(c: J): Pick<Snapshot, 'salinity'> {
  if (c.rule_id !== 'SALT') return {};
  return { salinity: {
    samples: (c.inputs.water_tests as J[]).map((sample) => ({
      parcelId: sample.parcel_id, sampledOn: sample.sampled_on, waterEcDsM: sample.EC_dS_m,
      coastalWell: sample.source === 'Coastal well',
    })),
    retestMonths: c.rule_state.params.retest_months.value,
    sensitiveCrops: c.rule_state.params.sensitive_crops.value,
  } };
}

function gapOf(c: J): Pick<Snapshot, 'gap'> {
  if (c.rule_id !== 'GAP') return {};
  const jobs = c.inputs.jobs as J[];
  const params = c.rule_state.params;
  return { gap: {
    params: { weeks: params.horizon_weeks.value, minPct: params.gap_min_pct_of_orders.value, minCrates: params.gap_min_crates.value },
    orders: (c.inputs.orders_weekly as J[]).map((o) => ({
      cropId: o.crop_id, cratesPerWeek: o.crates_per_week, sowingLeadDays: c.inputs.sowing_lead_time_days?.[o.crop_id]?.[0],
      multipliers: (o.multipliers ?? []).map((m: J) => ({ weekStart: m.week_start, factor: Number(m.factor) })),
    })),
    plantings: (c.inputs.plantings as J[]).map((p) => ({
      id: p.id, cropId: p.crop_id, estCrates: p.est_crates, harvestFrom: p.harvest_from, harvestTo: p.harvest_to,
      loggedCrates: jobs.filter((j) => j.kind === 'harvest' && j.planting_id === p.id).reduce((total, j) => total + j.crates, 0),
      // These two fixtures provide the PHI clearance (or a complete history with no spray).
      eligibility: p.safe_from ? { state: 'held', until: utc(p.safe_from) } : { state: 'clear' },
    })),
  } };
}

function dosesOf(c: J, jobs: J[]): Pick<Snapshot, 'doseChecks'> {
  if (c.id !== 'NEG-P0-1-dose-never-rounded') return {};
  const uses = c.inputs.label_uses as J[];
  const plantings = c.inputs.plantings as J[];
  return { doseChecks: [...jobs, ...c.synthetic_inputs.draft_jobs].map((job: J) => {
    const planting = plantings.find((p) => p.id === job.planting_ids[0]);
    const use = uses.find((l) => l.product_id === job.product_id && l.crop_id === planting?.crop_id);
    const dose = parseDecimal(job.dose_per_str);
    const area = parseDecimal(job.area_str ?? planting?.area_str);
    return { jobId: job.id, target: job.target ?? null, unit: use ? UNIT[use.dose_unit] : undefined,
      dose: dose.known ? dose.value : undefined, treatedAreaStr: area.known ? area.value : undefined };
  }) };
}

function sowingOf(c: J): Pick<Snapshot, 'sowing'> {
  if (c.id !== 'R04-sow-spinach-south-plain' && c.id !== SOW_NEG) return {};
  const input: J = c.inputs; const synthetic: J = c.synthetic_inputs;
  // NEG-P0-3 asks two «suitable parcels» queries; its spinach query is the one the SOW rule can answer today (chard has no yield/soil ceiling in the fixture).
  const requested: J = synthetic.requested ?? (synthetic.suitability_queries as J[]).find((q) => q.crop_id === 'spinach')!;
  const params: J = c.rule_state.params; const cropId = requested.crop_id as string;
  const cropFamily = 'Amaranthaceae'; // spinach family from RULES.md; the runtime receives the recorded family
  return { sowing: {
    cropId, cropFamily, area: requested.area_str,
    sameFamilyYears: params.same_family_years.value, diseaseYears: params.disease_years.value,
    rainDays: params.workable_rain_days.value, maxRain: params.workable_max_rain_mm.value,
    minSoil: params.germination_c.value[cropId].min, maxSoil: params.germination_c.value[cropId].poor_above,
    yieldKgPerArea: params.yield_kg_per_str.value[cropId], crateKg: params.crate_kg.value[cropId], wastePercent: params.waste_pct.value,
    parcels: (input.parcels as J[]).map(({ id }) => ({
      id, freeArea: synthetic.free_area_str[id], soil: synthetic.soil_temp_5_10cm_c[id],
      history: [...input.history[id], ...(synthetic.history_extra[id] ?? [])].filter((r: J) => r.family !== undefined)
        .map((r: J) => ({ family: r.family, date: r.harvested ?? r.season?.split('-')[0] })),
      flags: (input.disease_flags as J[]).filter((f) => f.parcel_id === id && f.level === 'high')
        .map((f) => ({ family: f.family, source: f.rule_id })),
      diseaseHistory: (input.disease_flags as J[]).filter((f) => f.parcel_id === id && f.history !== undefined)
        .map((f) => ({ family: f.family })), // unstructured history has no verified date
      rain: (input.weather_daily[id] ?? []).map((d: J) => ({ date: d.date, mm: d.rain_mm, forecast: d.kind === 'forecast' })),
    })),
  } };
}

function snapshot(c: J): Snapshot {
  const syn: J = c.synthetic_inputs ?? {};
  const uses: UseFact[] = ((c.inputs.label_uses ?? []) as J[]).map((l) => {
    const use: LabelUse = { scope: '', dose: makeDose(known('single'), known(UNIT[l.dose_unit]), parseDecimal(l.dose_min_per_str), parseDecimal('')), phiDays: parsePhiDays(String(l.phi_days)), reiHours: parseReiHours(String(l.rei_h)), maxApps: parseMaxApps('9') /* TEST-ONLY: the fixture has no value */ };
    return { productId: l.product_id, cropId: l.crop_id, target: l.target, ...(l.max_apps === null ? {} : { maxApps: l.max_apps as number }), ...(l.min_interval_days === null ? {} : { minIntervalDays: l.min_interval_days as number }), signed: requireSignOff(use, { by: 'test', on: '2026-11-01', fingerprint: fingerprint(use) }) };
  });
  const harvestGuard = c.rule_id === 'PHI-GUARD' ? (c.inputs.plantings as J[]).map((p) => ({
    plantingId: p.id, status: p.status, harvestFrom: p.harvest_from, harvestTo: p.harvest_to, estimatedCrates: p.est_crates,
    loggedCrates: (c.inputs.jobs as J[]).filter((j) => j.kind === 'harvest' && j.planting_id === p.id).map((j) => j.crates),
    scoutingCondition: (c.inputs.upstream_outputs as J[]).some((o) => o.rule_id === 'DM-SPIN' && o.planting_ids.includes(p.id) && (o.risk === 'medium' || o.risk === 'high')),
  })) : undefined;
  const jobs = [...(c.inputs.jobs ?? []), ...(syn.jobs ?? [])] as J[];
  return {
    asOf: utc(c.as_of), uses, harvestGuard, parcelsForInfo: ((c.inputs.parcels ?? []) as J[]).map((p) => p.id),
    plantings: ((c.inputs.plantings ?? []) as J[]).map((p) => ({ id: p.id, parcelId: p.parcel_id, cropId: p.crop_id })),
    jobs: jobs.filter((j) => j.kind === 'spray').map((j) => ({ id: j.id, kind: j.kind, status: j.status ?? 'done', plantingIds: j.planting_ids, productId: j.product_id, startedAt: utc(j.started_at), endedAt: j.ended_at ? utc(j.ended_at) : undefined /* never invented: a case with no end time expects «blocked» */ })),
    tasks: ((syn.worker_tasks ?? []) as J[]).map((t) => ({ id: t.id, plantingIds: t.planting_ids, at: utc(t.at) })),
    draftJobs: ([...(syn.draft_job ? [syn.draft_job] : []), ...(syn.draft_jobs ?? [])] as J[]).map((j) => ({ id: j.id, kind: j.kind, plantingIds: j.planting_ids, productId: j.product_id })),
    products: ((c.inputs.products ?? []) as J[]).map((p) => ({ id: p.id, groupCode: p.group_code ?? undefined })),
    ...sowingOf(c), ...weatherOf(c), ...frostOf(c), ...stockOf(c), ...gapOf(c), ...dosesOf(c, jobs), ...salinityOf(c),
    ruleStatus: { [c.rule_id]: c.rule_state.status === 'unsigned' ? 'unsigned' : 'signed' },
  };
}

/** Partial deep match with the README's operators; a scalar pattern against an array means «contains». */
function matches(actual: unknown, pat: unknown, tolerance?: number): boolean {
  if (typeof actual === 'number' && typeof pat === 'number' && tolerance !== undefined) return Math.abs(actual - pat) <= tolerance;
  if (pat && typeof pat === 'object' && !Array.isArray(pat)) {
    const p = pat as J;
    if (Object.keys(p).some((k) => k.startsWith('$'))) {
      return Object.entries(p).every(([op, v]) => {
        const a = ms(actual); const b = ms(v);
        if (op === '$exists') return (actual !== undefined) === v;
        if (op === '$ne') return a !== b;
        if (op === '$in') return (v as unknown[]).map(ms).includes(a);
        if (op === '$gt') return (a as number) > (b as number);
        if (op === '$gte') return (a as number) >= (b as number);
        if (op === '$lt') return (a as number) < (b as number);
        return (a as number) <= (b as number); // $lte
      });
    }
    return actual !== null && typeof actual === 'object' && Object.entries(p).every(([k, v]) => matches((actual as J)[k], v, tolerance));
  }
  if (Array.isArray(pat)) return Array.isArray(actual) && pat.every((v, i) => matches(actual[i], v, tolerance));
  return Array.isArray(actual) ? actual.map(ms).includes(ms(pat)) : ms(actual) === ms(pat);
}
const sameSet = (a: readonly string[], b: readonly string[]) => [...a].sort().join('|') === [...b].sort().join('|');

function check(c: J, outs: Output[]): void {
  const e = c.expected as J;
  const own = outs.filter((o) => o.rule_id === c.rule_id && o.category === e.category);
  expect(own.length, `an output ${c.rule_id}/${e.category}`).toBeGreaterThan(0);
  const o = own.find((x) => x.kind === e.kind && (!e.targets?.planting_ids || sameSet(x.planting_ids, e.targets.planting_ids))) ?? own[0];
  expect(o.kind).toBe(e.kind);
  if (e.mode === 'decide') expect(o.notify).toBe(false); // M3 sends nothing yet
  if (e.severity !== undefined && e.severity !== null) expect(o.severity).toBe(e.severity);
  if (e.confidence) expect(o.confidence).toBe(e.confidence);
  for (const k of ['parcel_ids', 'planting_ids', 'product_ids', 'crop_ids'] as const) if (e.targets?.[k]) expect(sameSet(o[k], e.targets[k]), `${k}: ${o[k]}`).toBe(true);
  if (e.window?.start !== undefined) expect(ms(o.window?.start)).toBe(ms(e.window.start));
  if (e.window?.end !== undefined) expect(ms(o.window?.end)).toBe(ms(e.window.end));
  // These two expected values are prose in the fixture («range = tmin − 3 … tmin − 1», «1–2 (EST)»): the structured values are checked instead.
  const PROSE = ['leaf_surface_estimate_c', 'cover_gain_c'];
  if (e.values?.leaf_surface_estimate_c) for (const [i, n] of (o.values.nights as J[]).entries()) for (const [pid, t] of Object.entries(n).filter(([k]) => k !== 'night')) {
    const r = (o.values.leaf_range_c as J[])[i][pid] as number[]; expect(r[0], `${pid} lo`).toBeCloseTo((t as number) - 3, 9); expect(r[1], `${pid} hi`).toBeCloseTo((t as number) - 1, 9);
  }
  if (e.values?.cover_gain_c) expect(o.values.cover_gain_range_c).toEqual([1, 2]);
  const crateKeys = ['supply', 'supply_by_planting', 'gap', 'gap_week1'];
  for (const [k, v] of Object.entries((e.values ?? {}) as J).filter(([k]) => !PROSE.includes(k))) {
    const tolerance = c.rule_id === 'GAP' && crateKeys.includes(k) ? e.tolerance?.crates : undefined;
    expect(matches(o.values[k], v, tolerance), `values.${k}: ${JSON.stringify(o.values[k])} vs ${JSON.stringify(v)}`).toBe(true);
  }
  for (const a of (e.also ?? []) as J[]) expect(outs.some((x) => matches(x, a)), `also ${JSON.stringify(a)}`).toBe(true);
  for (const v of (e.vetoes ?? []) as J[]) expect(outs.some((x) => x.vetoes.some((y) => matches(y, v))), `veto ${JSON.stringify(v)}`).toBe(true);
  for (const m of (e.must_not ?? []) as J[]) expect(outs.filter((x) => matches(x, m.match)), `must_not ${m.id}`).toEqual([]);
}

describe('golden cases', () => {
  it('every case file is a Demo-farm case named after its id and is classified (landed or pending)', () => {
    expect(cases).toHaveLength(28);
    for (const c of cases) { expect(c.farm).toBe('demo'); expect(c.expected.must_not?.length, c.id).toBeGreaterThan(0); }
    for (const id of LANDED) expect(cases.some((c) => c.id === id), id).toBe(true);
  });
  for (const c of cases) {
    const landed = LANDED.includes(c.id as string);
    (landed ? it : it.skip)(`${c.id}${landed ? '' : ' (pending: its rule is not built yet)'}`, () => check(c, runRules(snapshot(c))));
  }
  it('PHI-GUARD never decides without a signature or recommends harvest with a missing spray end', () => {
    const s = snapshot(cases.find((x) => x.id === 'R02-harvest-not-spray')!);
    const statuses: Snapshot['ruleStatus'][] = [{ 'PHI-GUARD': 'unsigned' }, {}];
    for (const ruleStatus of statuses) {
      const outs = runRules({ ...s, ruleStatus }).filter((o) => o.rule_id === 'PHI-GUARD');
      expect(outs).toHaveLength(1);
      expect(outs[0]).toMatchObject({ kind: 'info', notify: false, vetoes: [], values: { badge: 'not_signed_off' } });
      expect(outs[0].severity).toBeUndefined();
    }
    const jobs = s.jobs.map((j) => ({ ...j, endedAt: undefined }));
    const outs = runRules({ ...s, jobs }).filter((o) => o.rule_id === 'PHI-GUARD');
    expect(outs.some((o) => o.kind === 'recommendation')).toBe(false);
    expect(outs).toContainEqual(expect.objectContaining({ category: 'harvest_spray_conflict' }));
    const held = runRules({ ...s, asOf: '2026-11-08T09:00:00Z' }).filter((o) => o.rule_id === 'PHI-GUARD');
    expect(held.map((o) => o.kind)).toEqual(['block']);
  });
  it('R03 exposes recorded nitrogen inputs without a decision when unsigned', () => {
    const fixture = cases.find((c) => c.id === 'R03-n-leek-fertigation')!;
    const parcel = fixture.inputs.parcels[0];
    const reading = parcel.soil_test;
    const nitrogen = [{ parcelId: parcel.id, sampledOn: reading.date, nitrogenPpm: reading.N_ppm }];
    const rules = snapshot(fixture);
    const statuses: Snapshot['ruleStatus'][] = [{ N: 'unsigned' }, {}];
    for (const ruleStatus of statuses) {
      const output = runRules({ ...rules, ruleStatus, nitrogen }).filter((r) => r.rule_id === 'N');
      expect(output).toMatchObject([{
        kind: 'info', notify: false, vetoes: [], parcel_ids: [parcel.id],
        values: { badge: 'not_signed_off', sampled_on: reading.date, nitrogen_ppm: reading.N_ppm },
      }]);
      expect(output[0].severity).toBeUndefined();
      expect(output[0].window).toBeUndefined();
      expect(output[0].values.dose_per_str).toBeUndefined();
    }
    const missing = runRules({ ...rules, ruleStatus: {}, nitrogen: [{ parcelId: parcel.id }] });
    expect(missing.find((r) => r.rule_id === 'N')?.values).toMatchObject({ nitrogen_ppm: null });
  });
  it('SOW exposes inputs only without a signature and does not fill missing rainfall', () => {
    const s = snapshot(cases.find((c) => c.id === 'R04-sow-spinach-south-plain')!);
    const unsigned = runRules({ ...s, ruleStatus: {} }).filter((out) => out.rule_id === 'SOW');
    expect(unsigned).toMatchObject([{ kind: 'info', notify: false, vetoes: [] }]);
    const sowing = s.sowing!;
    const parcels = sowing.parcels.map((p) => ({ ...p, rain: [] }));
    const incomplete = runRules({ ...s, sowing: { ...sowing, parcels } });
    expect(incomplete.some((out) => out.rule_id === 'SOW' && out.kind === 'recommendation')).toBe(false);
  });
  it('SALT shows the sample without a verdict or notification until signed', () => {
    const c = cases.find((x) => x.id === 'A10-salt-pachi-well')!;
    const s = snapshot(c);
    const statuses: Snapshot['ruleStatus'][] = [{ SALT: 'unsigned' }, {}];
    for (const ruleStatus of statuses) {
      expect(runRules({ ...s, ruleStatus }).filter((o) => o.rule_id === 'SALT')).toEqual([{
        rule_id: 'SALT', kind: 'info', category: 'salinity_inputs', notify: false, parcel_ids: ['P3'],
        planting_ids: [], product_ids: [], crop_ids: [], vetoes: [],
        values: { water_EC_dS_m: 2.6, sampled_on: '2026-08', coastal_well: true, badge: 'not_signed_off' },
      }]);
    }
  });
  it('SALT never gives a verdict for missing EC or a missing retest threshold', () => {
    const s = snapshot(cases.find((x) => x.id === 'A10-salt-pachi-well')!);
    const facts = s.salinity!;
    const sample = facts.samples[0];
    for (const salinity of [
      { ...facts, samples: [{ ...sample, waterEcDsM: undefined }] },
      { ...facts, retestMonths: undefined },
    ]) {
      const [output] = runRules({ ...s, salinity }).filter((o) => o.rule_id === 'SALT');
      expect(output).toEqual({
        rule_id: 'SALT', kind: 'info', category: 'salinity_unknown', notify: false, parcel_ids: ['P3'],
        planting_ids: [], product_ids: [], crop_ids: [], vetoes: [],
        values: { water_EC_dS_m: salinity.samples[0].waterEcDsM, sampled_on: '2026-08', coastal_well: true, badge: 'unknown' },
      });
    }
  });
  it('FROST never offers a modeled harvest time with unsigned settings, missing hourly data or an unknown PHI', () => {
    const s = snapshot(cases.find((x) => x.id === 'R06-chicory-harvest-after-thaw')!);
    const frost = s.frost!;
    const thaw = frost.thaw!;
    const casesToBlock: Snapshot[] = [
      { ...s, ruleStatus: { FROST: 'unsigned' } },
      { ...s, frost: { ...frost, thaw: { ...thaw, hoursByParcel: {} } } },
      { ...s, jobs: [{ id: 'unresolved-spray', kind: 'spray', status: 'done', plantingIds: ['PL03'],
        productId: 'unresolved-product', startedAt: '2026-11-15T06:00:00Z', endedAt: undefined }] },
    ];
    for (const input of casesToBlock) {
      expect(runRules(input).filter((o) => o.rule_id === 'FROST' && o.category === 'no_harvest_before_thaw')).toEqual([]);
    }
  });
  it('GAP renders unsigned data and excludes unknown PHI without deciding', () => {
    const c = cases.find((fixture) => fixture.id === 'NEG-P0-2-phi-lot-not-supply')!;
    const s = snapshot(c);
    const states: Snapshot['ruleStatus'][] = [{ GAP: 'unsigned' }, {}];
    const expected = {
      rule_id: 'GAP', kind: 'info', category: 'supply_gap_inputs', notify: false,
      crop_ids: ['parsley'], parcel_ids: [], planting_ids: [], product_ids: [], vetoes: [],
    };
    const weeks = ['2026-11-16', '2026-11-23', '2026-11-30', '2026-12-07'];
    const clearSupply = weeks.map(() => 1680 / 77);
    const heldSupply = [0, 39, 39, 39];
    const orders = [45, 45, 45, 45];
    const supply = clearSupply.map((crates, i) => crates + heldSupply[i]);
    for (const ruleStatus of states) {
      const outputs = runRules({ ...s, ruleStatus }).filter((out) => out.rule_id === 'GAP');
      expect(outputs).toEqual([{ ...expected, values: {
        badge: 'not_signed_off', weeks, orders, supply,
        supply_by_planting: { PL07: clearSupply, PL12: heldSupply }, gap: orders.map((crates, i) => crates - supply[i]),
        excluded: [{ planting_id: 'PL12', until: '2026-11-23T08:30:00Z', reason: 'phi' }], unknown_planting_ids: [],
      } }]);
    }
    const gap = s.gap!;
    const [clear, held] = gap.plantings;
    const outputs = runRules({ ...s, gap: { ...gap, plantings: [clear, { ...held, eligibility: { state: 'unknown' } }] } }).filter((out) => out.rule_id === 'GAP');
    expect(outputs).toEqual([{ ...expected, values: {
      badge: 'inputs_unknown', weeks, orders, supply: clearSupply, supply_by_planting: { PL07: clearSupply },
      gap: orders.map((crates, i) => crates - clearSupply[i]), excluded: [], unknown_planting_ids: ['PL12'],
    } }]);
  });
  it('REG never clears a draft with a different target or a mismatched unit', () => {
    const fixture = cases.find((c) => c.id === 'NEG-P0-1-dose-never-rounded')!;
    const input = snapshot(fixture);
    const draft = input.doseChecks!.find((check) => check.jobId === 'DJ-D1')!;
    for (const check of [{ ...draft, target: 'Different target' }, { ...draft, unit: 'ml/str' as const }]) {
      const results = runRules({ ...input, doseChecks: [check] });
      expect(results.find((out) => out.category === 'label_dose')?.values.dose_in_range).toEqual({ 'DJ-D1': null });
      expect(results.filter((out) => out.category === 'dose_check_unknown' && out.values.job_id === 'DJ-D1')).toEqual([{
        rule_id: 'REG', kind: 'block', category: 'dose_check_unknown', severity: 'high', notify: false,
        parcel_ids: [], planting_ids: ['PL04'], product_ids: ['PR11'], crop_ids: [], values: { job_id: 'DJ-D1' },
        vetoes: [{ by: 'REG', vetoed: 'spray', job_id: 'DJ-D1', reason: 'dose_unknown' }],
      }]);
      // ev-35: the other draft has no dose check at all, which is blocked too (never read as «passed»)
      expect(results.filter((out) => out.category === 'dose_check_unknown' && out.values.job_id === 'DJ-D2')).toHaveLength(1);
    }
  });
  it('NEG-P0-3 (QA P0-3): the sowing rule never offers a flagged, recently-planted or too-small parcel, and shows why', () => {
    // The SOW half of the case. The generic «suitable parcels» list (category sow_suitable_parcels) is not built, so the case stays out of LANDED.
    const c = cases.find((x) => x.id === SOW_NEG)!;
    const s = snapshot(c);
    const sow = (input: Snapshot) => runRules(input).filter((o) => o.rule_id === 'SOW');
    const recs = sow(s).filter((o) => o.kind === 'recommendation');
    expect(recs.map((o) => o.parcel_ids)).toEqual([['P5']]);
    expect(recs[0].values.rejected).toEqual({ P1: ['same_family_recent', 'insufficient_free_area'], P2: ['same_family_recent', 'insufficient_free_area'], P3: ['disease_flag', 'same_family_recent', 'unknown_disease_history', 'insufficient_free_area'], P4: ['no_history', 'insufficient_free_area'] });
    // the mildew flag on P3 vetoes sowing there, by the DM-SPIN rule that raised it
    expect(recs[0].vetoes).toContainEqual({ by: 'DM-SPIN', vetoed: 'sow', parcel_id: 'P3', reason: 'disease_flag_family' });
    for (const id of ['P1', 'P2', 'P3']) expect(sow(s).some((o) => o.parcel_ids.includes(id) && o.kind === 'recommendation'), id).toBe(false);
    // no generic list, no chard sowing advice (no gap) and nothing at all without a signature
    expect(runRules(s).some((o) => o.category === 'sow_suitable_parcels')).toBe(false);
    expect(sow(s).some((o) => o.crop_ids.includes('chard'))).toBe(false);
    expect(sow({ ...s, ruleStatus: {} })).toMatchObject([{ kind: 'info', category: 'sowing_inputs', notify: false, vetoes: [] }]);
    // escape attempt: remove the flag and the veto goes away, but the family history alone still keeps P3 out (the flag is never the only reason)
    const sowing = s.sowing!;
    const unflagged = { ...s, sowing: { ...sowing, parcels: sowing.parcels.map((p) => ({ ...p, flags: [] })) } };
    expect(sow(unflagged).filter((o) => o.kind === 'recommendation').map((o) => o.parcel_ids)).toEqual([['P5']]);
    // escape attempt: a parcel whose free area is unknown is never offered
    const unknown = { ...s, sowing: { ...sowing, parcels: sowing.parcels.map((p) => (p.id === 'P5' ? { ...p, freeArea: '' } : p)) } };
    expect(sow(unknown).some((o) => o.kind === 'recommendation')).toBe(false);
  });
  it('R07 (supported parts): PHI holds the harvest, ROT blocks the draft it cannot judge, nothing recommends a spray or an alternative', () => {
    // Only these parts of R07 run: the «same_group_consecutive» rotation block, its alternatives list and the PHI-GUARD «lot_harvesting» veto are not built, so the case stays out of LANDED.
    const c = cases.find((x) => x.id === 'R07-parsley-hold-and-rotate')!;
    const outs = runRules(snapshot(c));
    expect(outs.some((o) => matches(o, (c.expected.also as J[])[0]))).toBe(true); // PHI phi_hold for PL12, safe_from 2026-11-23 10:30 Athens
    for (const m of c.expected.must_not as J[]) expect(outs.filter((o) => matches(o, m.match)), m.id).toEqual([]);
    const rot = outs.filter((o) => o.rule_id === 'ROT');
    expect(rot).toMatchObject([{ kind: 'block', category: 'rotation_unknown', planting_ids: ['PL12'], product_ids: ['PR05'], values: { status: 'unknown' }, vetoes: [{ by: 'ROT', vetoed: 'spray', product_id: 'PR05', reason: 'unknown_never_cleared' }] }]);
    expect(rot[0].values).not.toHaveProperty('alternatives');
    // escape attempt: a draft whose group is not recorded is blocked as well, never read as «a different group»
    const s = snapshot(c);
    const noGroup = runRules({ ...s, products: s.products.map((p) => (p.id === 'PR05' ? { id: p.id, groupCode: undefined } : p)) }).filter((o) => o.rule_id === 'ROT');
    expect(noGroup[0].values.missing).toContain('group_code');
  });
  it('the matcher itself goes red: an output that breaks a must_not is caught, a time in another offset still matches', () => {
    expect(matches({ rule_id: 'FROST', kind: 'alert' }, { rule_id: 'FROST', kind: { $in: ['alert', 'block'] } })).toBe(true);
    expect(matches({ values: { reentry_at: '2026-11-19T11:00:00Z' } }, { values: { reentry_at: '2026-11-19T13:00:00+02:00' } })).toBe(true);
    expect(matches({ values: { reentry_at: '2026-11-19T11:00:00Z' } }, { values: { reentry_at: { $lt: '2026-11-19T13:00:00+02:00' } } })).toBe(false);
    expect(matches({ planting_ids: ['PL01', 'PL02'] }, { planting_ids: 'PL02' })).toBe(true);
  });
});
