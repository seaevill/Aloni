import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { overBudget, raisedWithoutDecision, type BudgetFile } from '../helpers/tap-budget';

const file = JSON.parse(readFileSync(new URL('../fixtures/tap-budgets.json', import.meta.url), 'utf8')) as BudgetFile;
const decisions = readFileSync(new URL('../../../docs/DECISIONS.md', import.meta.url), 'utf8');
const one = (baseline: number, budget: number): BudgetFile => ({ viewport: '', scrollTolerance: 0.05, browsers: { x: { baseline: { 'O2.taps': baseline }, budget: { 'O2.taps': budget } } } });

describe('task-budget ratchet (pe-3)', () => {
  it('a count is exact: one tap more is red, the same or fewer is green', () => {
    expect(overBudget({ 'O2.taps': 2 }, { 'O2.taps': 2 }, 0.05)).toEqual([]);
    expect(overBudget({ 'O2.taps': 1 }, { 'O2.taps': 2 }, 0.05)).toEqual([]);
    expect(overBudget({ 'O2.taps': 3 }, { 'O2.taps': 2 }, 0.05)).toHaveLength(1);
    expect(overBudget({ 'O4.chars': 3 }, { 'O4.chars': 2 }, 0.05)).toHaveLength(1);
  });
  it('scrolled pixels get the tolerance, nothing else does', () => {
    expect(overBudget({ 'O2.scrollPx': 1890 }, { 'O2.scrollPx': 1800 }, 0.05)).toEqual([]);
    expect(overBudget({ 'O2.scrollPx': 1891 }, { 'O2.scrollPx': 1800 }, 0.05)).toHaveLength(1);
    expect(overBudget({ 'O2.screens': 3 }, { 'O2.screens': 2 }, 0.05)).toHaveLength(1);
  });
  const BROKEN: [string, unknown][] = [['missing', undefined], ['text', '0.01'], ['null', null], ['NaN', NaN], ['Infinity', Infinity], ['negative', -0.01]];
  it.each(BROKEN)('escape (bakim-sb3): a scroll tolerance that is %s is reported, never a silent pass', (_, v) => {
    expect(overBudget({ 'O2.scrollPx': 99999 }, { 'O2.scrollPx': 1800 }, v as number)).not.toEqual([]);
    expect(overBudget({ 'O2.taps': 2 }, { 'O2.taps': 2 }, v as number)).not.toEqual([]);
    expect(raisedWithoutDecision({ ...file, scrollTolerance: v as number }, decisions)).toHaveLength(1);
  });
  it('escape (bakim-sb3): scrollTolerance deleted from the committed file does not lift the scroll limit', () => {
    const { scrollTolerance: _gone, ...without } = file;
    const read = JSON.parse(JSON.stringify(without)) as BudgetFile;
    const budget = read.browsers.chromium!.budget;
    const grown = Object.fromEntries(Object.entries(budget).map(([k, v]) => [k, k.endsWith('.scrollPx') ? v * 10 : v]));
    expect(overBudget(grown, budget, read.scrollTolerance)).not.toEqual([]);
    expect(raisedWithoutDecision(read, decisions)).not.toEqual([]);
  });
  it.each(BROKEN)('escape (bakim-sb3): a budget or a measured value that is %s is reported', (_, v) => {
    const n = v as number;
    expect(overBudget({ 'O2.taps': 99999 }, { 'O2.taps': n }, 0.05)).not.toEqual([]);
    expect(overBudget({ 'O2.taps': n }, { 'O2.taps': 2 }, 0.05)).toHaveLength(1);
    if (v !== undefined) {
      expect(raisedWithoutDecision(one(n, 2), '| tap-budgets: O2.taps |')).not.toEqual([]);
      expect(raisedWithoutDecision(one(2, n), '| tap-budgets: O2.taps |')).not.toEqual([]);
    }
  });
  it('a vanished task or an unlisted one is reported, not ignored', () => {
    expect(overBudget({}, { 'O2.taps': 2 }, 0.05)).toHaveLength(1);
    expect(overBudget({ 'O2.taps': 2, 'O9.taps': 1 }, { 'O2.taps': 2 }, 0.05)).toHaveLength(1);
  });
  it('a budget above its baseline needs a «tap-budgets: <key>» DECISIONS line', () => {
    expect(raisedWithoutDecision(one(2, 3), '')).toHaveLength(1);
    expect(raisedWithoutDecision(one(2, 3), '| screen-heights: O2.taps |')).toHaveLength(1);
    expect(raisedWithoutDecision(one(2, 3), '| tap-budgets: O2.taps 2 → 3 |')).toEqual([]);
    // bakim-sb: an old line for the same key must not cover a later, unrecorded raise.
    expect(raisedWithoutDecision(one(2, 4), '| tap-budgets: O2.taps 2 → 3 |')).toHaveLength(1);
    expect(raisedWithoutDecision(one(2, 3), '| tap-budgets: O2.taps |')).toHaveLength(1);
    expect(raisedWithoutDecision(one(2, 2), '')).toEqual([]);
    expect(raisedWithoutDecision(one(3, 2), '')).toEqual([]);
  });
  it('the committed file: every budget is at or below its baseline, or has its DECISIONS line; all seven tasks are budgeted', () => {
    expect(raisedWithoutDecision(file, decisions)).toEqual([]);
    expect(Object.keys(file.browsers)).toContain('chromium');
    for (const b of Object.values(file.browsers)) {
      expect(Object.keys(b.budget)).toEqual(Object.keys(b.baseline));
      for (const id of ['O2', 'O4', 'O5-note', 'O7', 'O8', 'W1', 'W2']) for (const m of ['taps', 'chars', 'choices', 'scrollPx', 'screens']) expect(b.budget[`${id}.${m}`], `${id}.${m}`).toBeGreaterThanOrEqual(0);
    }
  });
});
