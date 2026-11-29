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
  it('a budget above its baseline needs a DECISIONS line', () => {
    expect(raisedWithoutDecision({ viewport: '', tolerance: 0.02, browsers: { x: { baseline: { 'a.height': 100 }, budget: { 'a.height': 101 } } } }, '')).toHaveLength(1);
    expect(raisedWithoutDecision({ viewport: '', tolerance: 0.02, browsers: { x: { baseline: { 'a.height': 100 }, budget: { 'a.height': 101 } } } }, '| screen-heights: a.height |')).toEqual([]);
  });
  it('the committed file: every budget is at or below its baseline, or has its DECISIONS line', () => {
    expect(raisedWithoutDecision(file, decisions)).toEqual([]);
    expect(Object.keys(file.browsers)).toContain('chromium');
  });
});
