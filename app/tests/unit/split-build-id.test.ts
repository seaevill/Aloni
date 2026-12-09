import { describe, expect, it } from 'vitest';
import { splitBuildId } from '../../src/ui/split-build-id';

describe('splitBuildId (q-3e)', () => {
  it('puts a letter-heavy hash in its own part, with and without a build date', () => {
    expect(splitBuildId('Αλώνι · έκδοση 16 Δεκ 2026 · abcdef1', 'abcdef1')).toEqual(['Αλώνι · έκδοση 16 Δεκ 2026 · ', 'abcdef1', '']);
    expect(splitBuildId('Αλώνι · έκδοση 050bef6', '050bef6')).toEqual(['Αλώνι · έκδοση ', '050bef6', '']);
  });
  it('keeps text after the id, and returns the line whole when the id is missing or empty', () => {
    expect(splitBuildId('a abcdef1 b', 'abcdef1')).toEqual(['a ', 'abcdef1', ' b']);
    expect(splitBuildId('no id here', 'abcdef1')).toEqual(['no id here', '', '']);
    expect(splitBuildId('no id here', '')).toEqual(['no id here', '', '']);
  });
});
