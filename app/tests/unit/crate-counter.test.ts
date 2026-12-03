import { describe, expect, it } from 'vitest';
import { MAX_CRATES, stepCrates } from '../../src/ui/CrateCounter';

// ev-48 (U22): the owner's and the worker's harvest forms share ONE counter. Its rules are the ones both forms already had: +1/+5/+10 add exactly, −1 never goes below 1 (below that the box is empty), 9999 is the top.
describe('stepCrates', () => {
  it('adds exactly +1, +5, +10 to what is typed; an empty or unreadable box counts as 0', () => {
    expect(stepCrates('', 1)).toBe('1');
    expect(stepCrates('16', 10)).toBe('26');
    expect(stepCrates(' 4 ', 5)).toBe('9');
    expect(stepCrates('abc', 5)).toBe('5');
  });
  it('−1 never goes below 1: from 1 (or 0, or empty) the box is emptied, not negative', () => {
    expect(stepCrates('2', -1)).toBe('1');
    expect(stepCrates('1', -1)).toBe('');
    expect(stepCrates('', -1)).toBe('');
  });
  it('stops at the top (escape attempt: tapping +10 above the maximum never passes it)', () => {
    expect(MAX_CRATES).toBe(9999);
    expect(stepCrates('9995', 10)).toBe('9999');
    expect(stepCrates('9999', 1)).toBe('9999');
  });
});
