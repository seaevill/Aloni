import { describe, expect, it } from 'vitest';
import { newestFirst } from '../../src/worker/newest-first';
import type { Row } from '../../src/db/schema';

const job = (id: string, done_at?: string): Row => ({ id, ...(done_at === undefined ? {} : { done_at }) }) as Row;

describe('dt-8 (66): the worker «Έχουν γίνει» list is newest first', () => {
  it('14 Νοε, 9 Νοε, 26 Νοε becomes 26, 14, 9', () => {
    const out = newestFirst([job('a', '2026-11-14T08:00:00Z'), job('b', '2026-11-09T08:00:00Z'), job('c', '2026-11-26T08:00:00Z')]);
    expect(out.map((r) => r.id)).toEqual(['c', 'a', 'b']);
  });
  it('a row without a readable time goes last and keeps its place among the others like it', () => {
    const out = newestFirst([job('x'), job('a', '2026-11-14T08:00:00Z'), job('y', 'garbage'), job('c', '2026-11-26T08:00:00Z')]);
    expect(out.map((r) => r.id)).toEqual(['c', 'a', 'x', 'y']);
  });
  it('does not change the list it was given', () => {
    const input = [job('a', '2026-11-14T08:00:00Z'), job('c', '2026-11-26T08:00:00Z')];
    newestFirst(input);
    expect(input.map((r) => r.id)).toEqual(['a', 'c']);
  });
});
