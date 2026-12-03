import { describe, expect, it } from 'vitest';
import { sowHint, supplyByCrop } from '../../src/orders/available';
import { cropFacts, loadFacts, noCutSlugs } from '../../src/orders/gap';
import type { Row } from '../../src/db/schema';

// hata-129 (safety rule 1, QA P0-2): a table the phone could not READ is not an empty table. With the spray rows gone, a planting sprayed yesterday looked «free» and was counted as crates that can be cut.
// `unreadable` says that one of the reads behind the waiting periods failed: no crop has supply that can be counted, every crop is «unknown».
const now = '2026-11-20T10:00:00.000Z';
const crops: Row[] = [{ id: 'c-sp', farm_id: 'f', slug: 'spinach' }];
const plantings: Row[] = [{ id: 'p1', farm_id: 'f', crop_id: 'c-sp', status: 'growing' }];
const links: Row[] = [{ id: 'l1', farm_id: 'f', planting_id: 'p1', job_id: 'j1' }];
const sprays: Row[] = [{ id: 's1', farm_id: 'f', job_id: 'j1', product_id: 'pq', sprayed_at: '2026-11-19T08:00:00Z', phi_days: '7', rei_hours: '24' }];

describe('hata-129: an unreadable table is unknown supply', () => {
  it('the spray rows were readable: the sprayed planting is held or unknown, never free (the control)', () => {
    const c = supplyByCrop(now, crops, plantings, links, sprays, [], []).spinach!;
    expect([c.free, c.held + c.unknown]).toEqual([0, 1]);
  });
  it('escape attempt: the spray rows could not be read (empty list + unreadable): nothing is counted as free, the crop says «unreadable»', () => {
    const s = supplyByCrop(now, crops, plantings, links, [], [], [], true);
    expect(s.spinach).toMatchObject({ free: 0, unreadable: true });
    expect(supplyByCrop(now, crops, plantings, [], [], [], [], true).spinach).toMatchObject({ free: 0, unreadable: true });
  });
  it('the same without the flag shows why it is needed: an empty list makes the planting free', () => {
    expect(supplyByCrop(now, crops, plantings, links, [], [], []).spinach?.free).toBe(1);
  });
  it('the plantings or the crops could not be read: every crop of the catalogue is unreadable, not «nothing is growing»', () => {
    const s = supplyByCrop(now, [], [], [], [], [], [], true);
    expect(s.rocket).toMatchObject({ free: 0, unreadable: true });
    expect(sowHint(s.rocket)).toBe('unknown');
  });
  it('the facts: an ordered unreadable crop cannot be cut now, and nothing says «ready»', () => {
    const s = supplyByCrop(now, crops, plantings, links, [], [], [], true);
    expect(cropFacts('spinach', 4, 0, undefined, s.spinach).noCut).toBe(true);
    const rows = loadFacts({ ordered: { spinach: 4 }, cutToday: {}, store: [], supply: s });
    expect(noCutSlugs(rows)).toEqual(['spinach']);
  });
  it('a readable table stays exactly as before (flag off)', () => {
    const a = supplyByCrop(now, crops, plantings, links, sprays, [], []);
    expect(a.spinach?.unreadable).toBeUndefined();
    expect(Object.keys(a)).toEqual(['spinach']);
  });
});
