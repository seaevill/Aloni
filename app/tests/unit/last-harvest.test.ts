import { describe, expect, it } from 'vitest';
import { lastHarvestOf } from '../../src/summary/today';

// dv-8: the «last harvest» line of a free planting on Σήμερα comes from the logged harvests of THAT planting only; nothing logged = no line.
const h = (id: string, planting_id: string, harvested_at: string, crates_str: string, deleted_at?: string) => ({ id, farm_id: 'f1', planting_id, harvested_at, crates_str, ...(deleted_at ? { deleted_at } : {}) });
describe('lastHarvestOf', () => {
  it('returns the latest harvest of the planting with its whole crates', () => {
    const rows = [h('a', 'p1', '2026-11-10T10:00:00Z', '4'), h('b', 'p1', '2026-11-20T10:00:00Z', '12'), h('c', 'p2', '2026-11-25T10:00:00Z', '30')];
    expect(lastHarvestOf('p1', rows)).toEqual({ at: '2026-11-20T10:00:00Z', crates: 12 });
  });
  it('nothing logged for the planting is undefined, never a made-up line', () => {
    expect(lastHarvestOf('p9', [h('a', 'p1', '2026-11-10T10:00:00Z', '4')])).toBeUndefined();
    expect(lastHarvestOf('p1', [])).toBeUndefined();
  });
  it('a deleted harvest and one with an unreadable time are ignored; an unreadable crate count stays unknown, not 0', () => {
    const rows = [h('a', 'p1', '2026-11-30T10:00:00Z', '9', '2026-12-01T00:00:00Z'), h('b', 'p1', 'garbage', '5'), h('c', 'p1', '2026-11-12T10:00:00Z', 'πολλές')];
    expect(lastHarvestOf('p1', rows)).toEqual({ at: '2026-11-12T10:00:00Z', crates: undefined });
  });
});
