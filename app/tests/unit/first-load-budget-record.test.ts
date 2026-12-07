import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

// ev-57: changing first-load-budget.json without a dated docs/DECISIONS.md row that names the measured value is red here (CI runs this in `npm test`; the test only reads files).
const read = (path: string) => readFileSync(new URL(path, import.meta.url), 'utf8');
const budget = JSON.parse(read('../e2e/first-load-budget.json')) as { measured: number; date: string; commit: string };
const decisions = read('../../../docs/DECISIONS.md');

// Pure so the red case is tested without touching the real files.
const hasBudgetRow = (text: string, b: { measured: number; date: string }) =>
  text.split('\n').some((line) => line.startsWith(`| ${b.date} |`) && line.includes(`${b.measured.toLocaleString('en-US')} B`));

describe('first-load-budget.json is backed by a DECISIONS row', () => {
  it('has a row dated like the file that names the measured bytes', () => {
    expect(hasBudgetRow(decisions, budget), `add a "| ${budget.date} | ... ${budget.measured.toLocaleString('en-US')} B ... |" row to docs/DECISIONS.md`).toBe(true);
  });
  it('escape attempt: a changed measured value or date has no row', () => {
    expect(hasBudgetRow(decisions, { ...budget, measured: budget.measured + 1 })).toBe(false);
    expect(hasBudgetRow(decisions, { ...budget, date: '2000-01-01' })).toBe(false);
  });
});
