import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { compare, grownWithoutDecision, violationKey, type FirstScreenFile } from '../helpers/first-screen';

const file = JSON.parse(readFileSync(new URL('../fixtures/first-screen.json', import.meta.url), 'utf8')) as FirstScreenFile;
const decisions = readFileSync(new URL('../../../docs/DECISIONS.md', import.meta.url), 'utf8');
const f = (baseline: string[], known: string[]): FirstScreenFile => ({ viewports: [375], baseline, known });

describe('first-screen contract (dv-29)', () => {
  it('a new violation is fresh, a violation that stopped is «fixed» and must leave the list', () => {
    expect(compare(['a'], ['a'], () => true)).toEqual({ fresh: [], fixed: [] });
    expect(compare(['a', 'b'], ['a'], () => true)).toEqual({ fresh: ['b'], fixed: [] });
    expect(compare([], ['a'], () => true)).toEqual({ fresh: [], fixed: ['a'] });
    expect(compare([], ['a', 'z'], (k) => k === 'a')).toEqual({ fresh: [], fixed: ['a'] });   // only the keys of the scope that ran count
  });
  it('the key names the clock, the width, the language and the subject', () => {
    expect(violationKey('noon', 375, 'el', 'held-count')).toBe('noon.375.el.held-count');
  });
  it('the list can only shrink: a key that is not in the baseline needs a «first-screen: <key>» DECISIONS line', () => {
    expect(grownWithoutDecision(f(['a'], ['a']), '')).toEqual([]);
    expect(grownWithoutDecision(f(['a', 'b'], ['a']), '')).toEqual([]);
    expect(grownWithoutDecision(f(['a'], ['a', 'b']), '')).toHaveLength(1);
    expect(grownWithoutDecision(f(['a'], ['a', 'b']), '| first-screen: b |')).toEqual([]);
    expect(grownWithoutDecision(f(['a'], ['a', 'a']), '')).toHaveLength(1);
  });
  it('the committed file: nothing grew without a DECISIONS line, and the three known problems are recorded', () => {
    expect(grownWithoutDecision(file, decisions)).toEqual([]);
    expect(file.viewports).toEqual([320, 375, 390, 430]);
    for (const subject of ['held-count', 'order-gap', 'first-job']) expect(file.baseline.some((k) => k.endsWith(`.${subject}`)), subject).toBe(true);
  });
});
