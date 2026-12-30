import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { overBudget, raisedWithoutDecision, type BudgetFile } from '../helpers/screen-budget';

const file = JSON.parse(readFileSync(new URL('../fixtures/screen-heights.json', import.meta.url), 'utf8')) as BudgetFile;
const decisions = readFileSync(new URL('../../../docs/DECISIONS.md', import.meta.url), 'utf8');

describe('screen-height ratchet (dv-1)', () => {
  it('passes at the budget, passes inside 2 %, fails above 2 %', () => {
    expect(overBudget({ 'a.height': 1000 }, { 'a.height': 1000 }, 0.02)).toEqual([]);
    expect(overBudget({ 'a.height': 1020 }, { 'a.height': 1000 }, 0.02)).toEqual([]);
    expect(overBudget({ 'a.height': 1021 }, { 'a.height': 1000 }, 0.02)).toHaveLength(1);
  });
  it('a vanished section or an unlisted one is reported, not ignored', () => {
    expect(overBudget({}, { 'a.top': 10 }, 0.02)).toHaveLength(1);
    expect(overBudget({ 'a.top': 10, 'b.top': 5 }, { 'a.top': 10 }, 0.02)).toHaveLength(1);
  });
  const BROKEN: [string, unknown][] = [['missing', undefined], ['text', '0.01'], ['null', null], ['NaN', NaN], ['Infinity', Infinity], ['negative', -0.01]];
  it.each(BROKEN)('escape (bakim-sb3): a tolerance that is %s is reported, never a silent pass', (_, v) => {
    expect(overBudget({ 'a.height': 99999 }, { 'a.height': 1000 }, v as number)).not.toEqual([]);
    expect(overBudget({ 'a.height': 1000 }, { 'a.height': 1000 }, v as number)).not.toEqual([]);
    expect(raisedWithoutDecision({ ...file, tolerance: v as number }, decisions)).toHaveLength(1);
  });
  it.each(BROKEN)('escape (bakim-sb3): a budget or a measured value that is %s is reported', (_, v) => {
    const n = v as number;
    expect(overBudget({ 'a.height': 99999 }, { 'a.height': n }, 0.02)).not.toEqual([]);
    expect(overBudget({ 'a.height': n }, { 'a.height': 1000 }, 0.02)).toHaveLength(1);
    if (v !== undefined) for (const [baseline, budget] of [[n, 100], [100, n]] as const) {
      expect(raisedWithoutDecision({ viewport: '', tolerance: 0.02, browsers: { x: { baseline: { 'a.height': baseline }, budget: { 'a.height': budget } } } }, '| screen-heights: a.height |')).not.toEqual([]);
    }
  });
  it('a budget above its baseline needs a DECISIONS line', () => {
    expect(raisedWithoutDecision({ viewport: '', tolerance: 0.02, browsers: { x: { baseline: { 'a.height': 100 }, budget: { 'a.height': 101 } } } }, '')).toHaveLength(1);
    expect(raisedWithoutDecision({ viewport: '', tolerance: 0.02, browsers: { x: { baseline: { 'a.height': 100 }, budget: { 'a.height': 101 } } } }, '| screen-heights: a.height 100 → 101 |')).toEqual([]);
  });
  // bakim-sb: an old line for the same key must not cover a later, unrecorded raise.
  const raised = (budget: number): BudgetFile => ({ viewport: '', tolerance: 0.02, browsers: { x: { baseline: { 'a.height': 100 }, budget: { 'a.height': budget } } } });
  it('an old line does not document a new value', () => {
    expect(raisedWithoutDecision(raised(120), '| screen-heights: a.height 100 → 110 |')).toHaveLength(1);
    expect(raisedWithoutDecision(raised(120), '| screen-heights: a.height 100 → 110 |\n| screen-heights: a.height raised 110 → 120 px |')).toEqual([]);
  });
  it.each([
    ['the value elsewhere on the line', '| screen-heights: a.height moved; PR #120 |'],
    ['the value after another key', '| screen-heights: a.height 100 → 110, screen-heights: b.height 100 → 120 |'],
    ['the value as the old side', '| screen-heights: a.height 120 → 110 |'],
    ['a line that lowered it to this value', '| screen-heights: a.height 130 → 120 |'],
    ['a longer number', '| screen-heights: a.height 100 → 1200 |'],
    ['a decimal', '| screen-heights: a.height 100 → 120.5 |'],
    ['a longer key', '| screen-heights: a.height-open 100 → 120 |'],
    ['the other ratchet', '| tap-budgets: a.height 100 → 120 |'],
  ])('escape attempt: %s', (_name, line) => {
    expect(raisedWithoutDecision(raised(120), line)).toHaveLength(1);
  });
  it('the committed file: every budget is at or below its baseline, or has its DECISIONS line', () => {
    expect(raisedWithoutDecision(file, decisions)).toEqual([]);
    expect(Object.keys(file.browsers)).toContain('chromium');
  });
});
