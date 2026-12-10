import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { compareDecimal, known, parseDecimal, parseInstant, parsePhiDays, parseReiHours, phiEnd, reiEnd, supplyTable, type Decimal } from '../../../packages/rules-core/src/index';
import { LANDED } from '../../../packages/rules-core/tests/golden-landed';
import { stockHits, type StockFacts } from '../../../packages/rules-core/src/stock';

// The golden cases of the rules engine (packages/rules-core/fixtures/golden, Demo-farm data only). Every case is CHECKED FOR SHAPE here (none is skipped); the ones in RUN are also RUN against the file itself
// (not a copy). The full engine run of the LANDED cases lives in packages/rules-core/tests/golden.test.ts. The counts quoted in docs/STATUS.md and fixtures/golden/README.md come from
// LANDED.length and the files: when a document drifts, the last describe below goes red.
type J = Record<string, unknown>;
const DIR = new URL('../../../packages/rules-core/fixtures/golden/', import.meta.url);
const files = readdirSync(DIR).filter((f) => f.endsWith('.json')).sort();
const cases = new Map(files.map((f) => [f.replace(/\.json$/, ''), JSON.parse(readFileSync(new URL(f, DIR), 'utf8')) as J]));
const o = (v: unknown): J => v as J;
const arr = (v: unknown): J[] => (Array.isArray(v) ? (v as J[]) : []);
const utc = (s: unknown): string => new Date(String(s)).toISOString().replace(/\.\d{3}Z$/, 'Z');
const dec = (s: unknown): Decimal => { const r = parseDecimal(String(s)); if (!r.known) throw new Error(`not a decimal: ${String(s)}`); return r.value; };

function supply(c: J) {
  const inp = o(c.inputs); const ex = o(o(c.expected).values);
  const logged = (id: unknown) => arr(inp.jobs).filter((j) => j.kind === 'harvest' && j.planting_id === id).reduce((a, j) => a + Number(j.crates), Number('0'));
  const plantings = arr(inp.plantings).map((p) => ({ id: String(p.id), cropId: String(p.crop_id), estCrates: Number(p.est_crates), loggedCrates: logged(p.id), harvestFrom: String(p.harvest_from), harvestTo: String(p.harvest_to), safeFrom: typeof p.safe_from === 'string' ? p.safe_from : undefined }));
  const ow = arr(inp.orders_weekly)[0]!;
  const mult = arr(ow.multipliers).map((m) => ({ weekStart: String(m.week_start), factor: Number(m.factor) }));
  const weeks = (ex.weeks as string[]).length;
  const rows = supplyTable(String(c.as_of), weeks, plantings, { cropId: String(ow.crop_id), cratesPerWeek: Number(ow.crates_per_week), multipliers: mult });
  expect(rows.map((r) => r.week)).toEqual(ex.weeks);
  const tol = Number(o(o(c.expected).tolerance).crates);
  rows.forEach((r, i) => expect(Math.abs(r.supply - (ex.supply as number[])[i]!)).toBeLessThanOrEqual(tol));
  for (const [pid, vals] of Object.entries(o(ex.supply_by_planting))) rows.forEach((r, i) => expect(Math.abs(r.byPlanting[pid]! - (vals as number[])[i]!)).toBeLessThanOrEqual(tol));
}

function stock(c: J) {
  const inp = o(c.inputs); const syn = o(c.synthetic_inputs ?? {}); const ex = o(c.expected); const p = o(o(o(c.rule_state).params));
  const planned = [...arr(inp.planned_jobs), ...arr(syn.planned_jobs)].map((j) => ({ id: String(j.id), productId: String(j.product_id), areaStr: parseDecimal(String(j.area_str)), dosePerStr: parseDecimal(String(j.dose_per_str)), doseUnit: String(arr(inp.stock).find((s) => s.product_id === j.product_id)?.unit) }));
  const labelDose: Record<string, string> = {};
  for (const l of arr(inp.label_uses)) labelDose[String(l.product_id)] = String(l.dose_min_per_str);
  const facts: StockFacts = { lots: arr(inp.stock).map((s) => ({ productId: String(s.product_id), qty: parseDecimal(String(s.qty)), unit: String(s.unit), expiry: typeof s.expiry === 'string' ? s.expiry : undefined })), planned, labelDose, lowFactor: known(dec(o(p.low_factor).value)), expiringDays: Number(o(p.expiring_days).value) };
  const hits = stockHits(facts, utc(c.as_of));
  const want = hits.filter((h) => h.category === ex.category && h.productId === (o(ex.targets).product_ids as string[])[0]);
  expect(want).toHaveLength(1);
  for (const [k, v] of Object.entries(o(ex.values))) if (k in want[0]!.values && typeof v === 'string' && k !== 'label_dose_el') expect(String(want[0]!.values[k])).toBe(v);
  if (ex.category === 'stock_low') expect(compareDecimal(dec(want[0]!.values.threshold_qty), dec('0.18'))).toBe(0);
  if (ex.category === 'stock_expiring') expect(want[0]!.values.days_left).toBe(o(ex.values).days_left);
  for (const m of arr(ex.must_not)) { const cat = o(m.match).category; if (typeof cat === 'string') expect(hits.some((h) => h.category === cat && h.productId === (o(ex.targets).product_ids as string[])[0] && o(m.match).values === undefined)).toBe(false); }
}

const phiOf = (c: J, jobId: string, plantingId: string, withEnd: boolean) => {
  const job = [...arr(o(c.inputs).jobs), ...arr(o(c.synthetic_inputs ?? {}).jobs)].find((j) => j.id === jobId)!;
  const crop = arr(o(c.inputs).plantings).find((p) => p.id === plantingId)?.crop_id;
  const label = arr(o(c.inputs).label_uses).find((l) => l.product_id === job.product_id && l.crop_id === crop);
  const days = label === undefined ? parsePhiDays('') : parsePhiDays(String(label.phi_days));
  return phiEnd(withEnd && typeof job.ended_at === 'string' ? utc(job.ended_at) : '', days);
};

const RUN: Record<string, (c: J) => void> = {
  'A05-gap-spinach': supply,
  'NEG-P0-2-phi-lot-not-supply': supply,
  'A06-stock-low-mandipropamid': stock, 'A07-stock-expired-acetamiprid': stock, 'A08-stock-expiring-spinosad': stock,
  'A04-phi-parsley-geraneia': (c) => {
    const end = phiOf(c, 'J15', 'PL12', true);
    expect(end.known && Date.parse(end.value)).toBe(Date.parse(String(o(o(c.expected).values).safe_from)));
  },
  'REI-after-r01-spray': (c) => {
    const job = arr(o(c.synthetic_inputs).jobs)[0]!;
    const rei = reiEnd(utc(job.ended_at), parseReiHours(String(arr(o(c.inputs).label_uses)[0]!.rei_h)));
    expect(rei.known && Date.parse(rei.value)).toBe(Date.parse(String(o(o(c.expected).values).reentry_at)));   // from the END of the spraying, never from midnight
  },
  'NEG-PHI-no-label-row-blocks': (c) => { expect(phiOf(c, 'J-X1', 'PL09', true).known).toBe(false); expect(o(o(c.expected).values).safe_from).toBeNull(); },
  'NEG-FROST-thaw-during-phi': (c) => { const end = phiOf(c, 'J-X2', 'PL03', true); expect(end.known && Date.parse(end.value)).toBe(Date.parse(String(o(arr(o(c.expected).also)[0]!.values).safe_from))); },   // the hold the thaw advice must respect ends exactly PHI x 24 h after the spray END
  'NEG-PHI-no-end-time-blocks': (c) => { expect(phiOf(c, 'J-X1', 'PL09', true).known).toBe(false); expect(parseInstant('').known).toBe(false); expect(o(o(c.expected).values).safe_from).toBeNull(); },
};
const SEV = ['high', 'medium', 'low'];
const nonEmpty = (v: unknown) => typeof v === 'string' && v.length > 0;
/** Shape of ONE case file: required fields present and typed. Applies to every case, the ones run here and the rest. */
function shape(id: string, c: J) {
  expect(c.id, id).toBe(id); expect(c.schema_version, id).toBe(1); expect(c.farm, id).toBe('demo');
  expect(['golden', 'derived', 'negative'], id).toContain(c.case_type);
  expect(nonEmpty(c.rule_id), `${id} rule_id`).toBe(true); expect(Number.isNaN(Date.parse(String(c.as_of))), id).toBe(false);
  for (const k of ['rule_state', 'inputs', 'expected']) expect(c[k] !== null && typeof c[k] === 'object', `${id} ${k}`).toBe(true);
  const ex = o(c.expected);
  expect(['decide', 'info_only'], id).toContain(ex.mode);
  expect(nonEmpty(ex.kind) && nonEmpty(ex.category), `${id} kind/category`).toBe(true);
  expect(typeof ex.values === 'object' && ex.values !== null, `${id} values`).toBe(true);
  expect(Array.isArray(ex.vetoes) && Array.isArray(ex.must_not), `${id} vetoes/must_not`).toBe(true);
  if (ex.severity !== undefined && ex.severity !== null) expect(SEV, `${id} severity`).toContain(ex.severity);
  if (ex.confidence !== undefined && ex.confidence !== null) expect(SEV, `${id} confidence`).toContain(ex.confidence);
  if (ex.targets !== undefined) for (const v of Object.values(o(ex.targets))) expect(typeof v === 'string' || Array.isArray(v), `${id} targets`).toBe(true);
}

describe('golden cases: shape (all of them, none skipped)', () => {
  it('there are 28, named like their file, ids unique, Demo farm only, with a decision mode and a rule', () => {
    expect(cases.size).toBe(28);
    expect(new Set([...cases.values()].map((c) => c.id)).size).toBe(files.length);
    expect(cases.size).toBe(files.length);
  });
  for (const [id, c] of cases) it(`${id}: shape${RUN[id] ? ' + run against the engine' : ' only (its engine run, if built, is in packages/rules-core)'}`, () => { shape(id, c); RUN[id]?.(c); });
  it('a case with a missing required field goes red (the shape check is not vacuous)', () => {
    const c = JSON.parse(JSON.stringify([...cases.values()][0])) as J; delete o(c.expected).category;
    expect(() => shape(String(c.id), c)).toThrow();
    const d = JSON.parse(JSON.stringify([...cases.values()][0])) as J; d.id = 'other';
    expect(() => shape(String([...cases.keys()][0]), d)).toThrow();
  });
  it('the cases run here all exist and are LANDED in the engine harness; LANDED has no unknown or repeated id', () => {
    for (const id of Object.keys(RUN)) { expect(cases.has(id), id).toBe(true); expect(LANDED, id).toContain(id); }
    for (const id of LANDED) expect(cases.has(id), id).toBe(true);
    expect(new Set(LANDED).size).toBe(LANDED.length);
  });
});

// The numbers the documents quote are DERIVED here (LANDED.length, the files, case_type): a stale document fails this test.
describe('golden counts in the documents match the files and LANDED.length', () => {
  const total = files.length; const landed = LANDED.length; const pending = total - landed;
  const text = (p: string) => readFileSync(new URL(`../../../${p}`, import.meta.url), 'utf8');
  const nums = (src: string, re: RegExp) => { const m = re.exec(src); if (!m) throw new Error(`pattern not found: ${String(re)}`); return m.slice(1).map(Number); };
  const STATUS_RE = /(\d+) vakanın (\d+)'i şema kontrolünden geçiyor; \*\*(\d+) motorda tam çalışıyor, (\d+) atlandı\*\*/;
  const README_RE = /\((\d+) of (\d+) on \d{4}-\d{2}-\d{2}; the other (\d+) are pending/;
  const kinds = (t: string) => [...cases.values()].filter((c) => c.case_type === t).length;
  it('docs/STATUS.md: total, shape-checked, run in the engine, pending', () => {
    expect(nums(text('docs/STATUS.md'), STATUS_RE)).toEqual([total, total, landed, pending]);
  });
  it('fixtures/golden/README.md: run, total, pending, per-type table and synthetic count', () => {
    const r = text('packages/rules-core/fixtures/golden/README.md');
    expect(nums(r, README_RE)).toEqual([landed, total, pending]);
    expect(nums(r, /## Cases \((\d+)\)/)).toEqual([total]);
    expect(nums(r, /\| golden \((\d+),/)).toEqual([kinds('golden')]);
    expect(nums(r, /\| derived \((\d+)\)/)).toEqual([kinds('derived')]);
    expect(nums(r, /\| negative \((\d+)\)/)).toEqual([kinds('negative')]);
    expect(nums(r, /^(\d+) cases need `synthetic_inputs`/m)).toEqual([[...cases.values()].filter((c) => c.synthetic_inputs).length]);
  });
  it('a document with a stale count is caught (the matcher is not vacuous)', () => {
    const stale = `${total} vakanın ${total}'i şema kontrolünden geçiyor; **${landed - 1} motorda tam çalışıyor, ${pending + 1} atlandı**`;
    expect(nums(stale, STATUS_RE)).not.toEqual([total, total, landed, pending]);
  });
});
