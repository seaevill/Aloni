import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';

// q-3g: the e2e tests are split across parallel CI jobs. A matrix and a «--shard=i/N» that disagree would SILENTLY skip tests
// (matrix 1..4 with /5 never runs the fifth part) and every job would still be green. This test is the attempt to get away with it.
const ci = readFileSync(new URL('../../../.github/workflows/ci.yml', import.meta.url), 'utf8');
const e2e = ci.slice(ci.indexOf('\n  e2e:'), ci.indexOf('\n  check:'));

describe('ci.yml: every e2e part runs', () => {
  const parts = (e2e.match(/^\s*shard: \[([\d, ]+)\]$/m)?.[1] ?? '').split(',').map(Number);

  it('the matrix is 1..N without a gap or a repeat, fifteen parts or more (with twelve, one part ran 14-17 of the 20 minutes)', () => {
    expect(parts).toEqual(parts.map((_, i) => i + 1));
    expect(parts.length).toBeGreaterThanOrEqual(15);
    expect(e2e).not.toMatch(/^\s*(exclude|include):/m);
  });

  it('the divisor is the number of jobs itself, never a number typed a second time', () => {
    expect(e2e.match(/--shard=.*$/gm)).toEqual(['--shard=${{ matrix.shard }}/${{ strategy.job-total }}']);
    expect(e2e).toContain('name: e2e (shard ${{ matrix.shard }}/${{ strategy.job-total }})');
  });

  it('«check» still waits for the e2e jobs', () => {
    expect(ci).toMatch(/\n  check:\n(.*\n)*?\s*needs: \[changes, static, e2e\]/);
  });
});
