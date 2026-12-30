import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { baseRevision, loosenedWithoutRecord, readAt, type Ratchet } from '../helpers/budget-base';

const file = (baseline: number, budget: number, tolerance = 0.02): Ratchet => ({ tolerance, browsers: { x: { baseline: { 'a.height': baseline }, budget: { 'a.height': budget } } } });
const check = (base: Ratchet, head: Ratchet, headDecisions = '', baseDecisions = '') => loosenedWithoutRecord('screen-heights', base, head, baseDecisions, headDecisions);
const line = (old: number | string, next: number | string, key = 'a.height') => `| screen-heights: ${key} ${old} → ${next} |`;

describe('budget ratchets against the base revision (bakim-sb2)', () => {
  it('escape: baseline and budget raised together to 999 with no record is red', () => {
    expect(check(file(100, 100), file(999, 999))).not.toEqual([]);
    expect(check(file(100, 100), file(999, 999), line(100, 999))).toEqual([]);
  });
  it('escape: the baseline alone (headroom for later) is red too', () => {
    expect(check(file(100, 90), file(999, 90))).toHaveLength(1);
  });
  it('escape: a raise back to an already recorded value is not covered by the old line', () => {
    const old = line(100, 120);
    expect(check(file(100, 100), file(100, 120), old, old)).toHaveLength(1);
    expect(check(file(100, 100), file(120, 120), old, old)).not.toEqual([]);
    expect(check(file(100, 100), file(120, 120), `${old}\n${line(100, 120)} again, 2026-12-30`, old)).toEqual([]);
  });
  it('escape: the record must name this prefix, this key, the base value and the new value', () => {
    for (const wrong of [line(100, 998), line(100, 9990), line(101, 999), line(100, 999, 'b.height'), '| tap-budgets: a.height 100 → 999 |', '| screen-heights: a.height |']) {
      expect(check(file(100, 100), file(999, 999), wrong), wrong).not.toEqual([]);
    }
  });
  it('escape: a raised tolerance needs its record', () => {
    expect(check(file(100, 100), file(100, 100, 5))).toHaveLength(1);
    expect(check(file(100, 100), file(100, 100, 5), line(0.02, 5, 'tolerance'))).toEqual([]);
    const tap = (scrollTolerance: number): Ratchet => ({ scrollTolerance, browsers: {} });
    expect(loosenedWithoutRecord('tap-budgets', tap(0.05), tap(0.5), '', '')).toHaveLength(1);
  });
  // bakim-sb3 (bekçi #1555): a tolerance that is deleted or is not a number made every comparison false, so nothing was ever over budget.
  const tap = (scrollTolerance: unknown): Ratchet => ({ scrollTolerance: scrollTolerance as number, browsers: {} });
  const BROKEN: [string, unknown][] = [['text', '0.01'], ['null', null], ['NaN', NaN], ['Infinity', Infinity], ['1e999 in the file', JSON.parse('1e999')], ['negative', -0.01]];
  it('escape: deleting a tolerance is red, with or without a record', () => {
    const gone: Ratchet = { browsers: file(100, 100).browsers };
    expect(check(file(100, 100), gone)).toHaveLength(1);
    expect(check(file(100, 100), gone, line(0.02, 0, 'tolerance'))).toHaveLength(1);
    expect(loosenedWithoutRecord('tap-budgets', tap(0.05), { browsers: {} }, '', '')).toHaveLength(1);
  });
  it.each(BROKEN)('escape: a tolerance, baseline or budget that becomes %s is red', (_, v) => {
    const n = v as number;
    expect(check(file(100, 100), file(100, 100, n))).toHaveLength(1);
    expect(loosenedWithoutRecord('tap-budgets', tap(0.05), tap(v), '', '')).toHaveLength(1);
    expect(check(file(100, 100), file(n, 100))).toHaveLength(1);
    expect(check(file(100, 100), file(100, n))).toHaveLength(1);
    expect(check({ browsers: {} }, file(n, n))).toHaveLength(2); // a new key is not a way in either
  });
  it('unchanged, lowered and new keys ask for nothing; several recorded steps count as one raise (a stale local base)', () => {
    expect(check(file(100, 100), file(100, 100))).toEqual([]);
    expect(check(file(100, 100), file(90, 80, 0.01))).toEqual([]);
    expect(check(file(100, 100), { tolerance: 0.02, browsers: { x: { baseline: {}, budget: {} } } })).toEqual([]); // a section that is gone leaves the file
    expect(check({ browsers: {} }, file(999, 999))).toEqual([]);
    expect(check(file(100, 100), file(120, 120), `${line(100, 110)}\n${line(110, 120)}`)).toEqual([]);
    expect(check(file(100, 100), file(120, 120), line(110, 120))).not.toEqual([]);
  });
});

// Which revision is the base: run on throwaway repositories.
describe('the base revision (bakim-sb2)', () => {
  let dir = '';
  const env = { ...process.env, GIT_AUTHOR_NAME: 't', GIT_AUTHOR_EMAIL: 't@example.invalid', GIT_COMMITTER_NAME: 't', GIT_COMMITTER_EMAIL: 't@example.invalid' };
  const git = (cwd: string, ...args: string[]) => execFileSync('git', args, { cwd, env, stdio: 'pipe' }).toString().trim();
  const commit = (cwd: string, text: string) => { writeFileSync(join(cwd, 'f.json'), text); git(cwd, 'add', 'f.json'); git(cwd, 'commit', '-qm', text); return git(cwd, 'rev-parse', 'HEAD'); };
  let first = '';
  beforeAll(() => {
    dir = mkdtempSync(join(tmpdir(), 'budget-base-'));
    const full = join(dir, 'full');
    git(dir, 'init', '-q', '-b', 'main', full);
    first = commit(full, '1');
    git(full, 'update-ref', 'refs/remotes/origin/main', first);
    git(full, 'checkout', '-q', '-b', 'work');
    commit(full, '2');
    commit(full, '3');
    git(dir, 'clone', '-q', '--depth', '1', '--branch', 'work', `file://${full}`, 'shallow');
    git(dir, 'clone', '-q', '--depth', '2', '--branch', 'work', `file://${full}`, 'two');
  });
  afterAll(() => rmSync(dir, { recursive: true, force: true }));

  it('a full clone uses the merge base with origin/main, and reads the file there', () => {
    const base = baseRevision(join(dir, 'full'), {});
    expect(base).toEqual({ ref: first });
    expect(readAt(join(dir, 'full'), first, 'f.json')).toBe('1');
    expect(readAt(join(dir, 'full'), first, 'missing.json')).toBeNull();
  });
  it('a shallow local clone is skipped, not red', () => {
    expect(baseRevision(join(dir, 'shallow'), {})).toHaveProperty('skip');
  });
  it('CI compares with HEAD^1 and fails closed when the checkout cannot show it', () => {
    expect(baseRevision(join(dir, 'two'), { GITHUB_ACTIONS: 'true' })).toEqual({ ref: git(join(dir, 'two'), 'rev-parse', 'HEAD^1') });
    expect(() => baseRevision(join(dir, 'shallow'), { GITHUB_ACTIONS: 'true' })).toThrow(/fetch-depth/);
    expect(() => baseRevision(join(dir, 'full'), { BUDGET_BASE: 'no-such-ref' })).toThrow();
  });
});

// The committed files against the base revision.
const root = fileURLToPath(new URL('../../../', import.meta.url));
describe('the committed budgets against the base revision', () => {
  for (const [prefix, path] of [['screen-heights', 'app/tests/fixtures/screen-heights.json'], ['tap-budgets', 'app/tests/fixtures/tap-budgets.json']] as const) {
    it(`${prefix}: nothing is loosened without a new DECISIONS record`, (ctx) => {
      const base = baseRevision(root, process.env);
      if ('skip' in base) return ctx.skip(base.skip);
      const [was, wasDecisions] = [readAt(root, base.ref, path), readAt(root, base.ref, 'docs/DECISIONS.md')];
      if (was === null) return ctx.skip(`${path} is new`);
      const now = (p: string) => readFileSync(join(root, p), 'utf8');
      expect(loosenedWithoutRecord(prefix, JSON.parse(was) as Ratchet, JSON.parse(now(path)) as Ratchet, wasDecisions ?? '', now('docs/DECISIONS.md'))).toEqual([]);
    });
  }
});
