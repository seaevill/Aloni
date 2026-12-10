import { describe, expect, it } from 'vitest';
import type { Row } from '../../src/db/schema';
import { supplyByCrop } from '../../src/orders/available';
import { cutTodayBySlug } from '../../src/orders/tomorrow';
import { recentPace } from '../../src/summary/crop-stats';
import { cratesLogged } from '../../src/summary/today';
import { storeStock } from '../../src/stock/store-stock';
import { TEST_FARM_ID as F } from '../helpers/factories';

// op-3c (A7, A9): every screen counts the SAME harvested crates. «Archive» on a planting is a soft delete (`deleted_at`, undo for 5 s): the planting is finished, the crates were really cut.
// Fictional data only.
const TODAY = '2026-12-10';
const NOW = `${TODAY}T10:00:00.000Z`;
const crops: Row[] = [{ id: 'c-sp', farm_id: F, slug: 'spinach' }, { id: 'c-ro', farm_id: F, slug: 'rocket' }];
const live: Row = { id: 'p-sp2', farm_id: F, crop_id: 'c-sp', status: 'growing' };
const archivedSp: Row = { id: 'p-sp', farm_id: F, crop_id: 'c-sp', status: 'finished', deleted_at: '2026-12-09T08:00:00Z' };
const h = (id: string, planting_id: string, at: string, crates_str: string, destination?: string): Row => ({ id, farm_id: F, planting_id, harvested_at: at, crates_str, ...(destination ? { destination } : {}) });

describe('op-3c: harvests of an archived planting are counted by every screen', () => {
  const hv = [h('1', 'p-sp', `${TODAY}T05:00:00Z`, '7', 'store')];
  const plantings = [archivedSp, live];

  it('A7 «cut today» (cutTodayBySlug) and the store (storeStock) count the same 7 crates', () => {
    const cut = cutTodayBySlug(TODAY, hv, plantings, crops).spinach;
    const store = storeStock(TODAY, hv, plantings, crops, {}, {}).find((l) => l.slug === 'spinach')?.store;
    expect([cut, store]).toEqual([7, 7]);
  });

  it('A9 the Παραγγελίες tile, the crop card and the crop list say the same 7 crates in 7 days', () => {
    const tile = cratesLogged(hv, NOW, 7);
    const card = supplyByCrop(NOW, crops, plantings, [], [], hv, []).spinach?.cut7;
    const list = recentPace('c-sp', plantings, hv, TODAY, 7)?.crates;
    expect([tile, card, list]).toEqual([7, 7, 7]);
  });

  it('A9 with NO live planting left the crop card still has its crates (no card number = unknown, but the crates exist)', () => {
    const only = [archivedSp];
    expect(supplyByCrop(NOW, crops, only, [], [], hv, []).spinach?.cut7).toBe(7);
    expect(recentPace('c-sp', only, hv, TODAY, 7)?.crates).toBe(7);
  });

  it('the 21-day pace (CropPace) counts the archived planting\'s crates too', () => {
    expect(recentPace('c-sp', plantings, hv, TODAY, 21)).toEqual({ perDay: 7 / 21, crates: 7 });
  });

  it('the archived planting adds no live planting to the supply (free/held stay about growing plantings only)', () => {
    const s = supplyByCrop(NOW, crops, [archivedSp], [], [], hv, []).spinach!;
    expect([s.free, s.held, s.unknown]).toEqual([0, 0, 0]);
  });

  it('escape attempt: a harvest of a planting that does not exist at all is still counted by no screen (nothing to name its crop)', () => {
    const lost = [h('9', 'p-missing', `${TODAY}T05:00:00Z`, '4', 'store')];
    expect(cutTodayBySlug(TODAY, lost, plantings, crops)).toEqual({});
    expect(storeStock(TODAY, lost, plantings, crops, {}, {})).toEqual([]);
    expect(recentPace('c-sp', plantings, lost, TODAY, 7)).toBeUndefined();
    expect(supplyByCrop(NOW, crops, plantings, [], [], lost, []).spinach?.cut7).toBe(0);
  });

  it('another crop\'s archived planting does not leak into this crop', () => {
    const roArchived: Row = { id: 'p-ro', farm_id: F, crop_id: 'c-ro', deleted_at: 'x' };
    const rocket = [h('2', 'p-ro', `${TODAY}T05:00:00Z`, '3', 'store')];
    expect(recentPace('c-sp', [archivedSp, live, roArchived], rocket, TODAY, 7)).toBeUndefined();
    expect(cutTodayBySlug(TODAY, rocket, [archivedSp, live, roArchived], crops)).toEqual({ rocket: 3 });
  });

  it('a deleted HARVEST row is counted by no screen (the tile, the card, the list, today, the store: one rule)', () => {
    const gone = [{ ...hv[0]!, deleted_at: 'x' }];
    expect(cratesLogged(gone, NOW, 7)).toBeUndefined();
    expect(cutTodayBySlug(TODAY, gone, plantings, crops)).toEqual({});
    expect(storeStock(TODAY, gone, plantings, crops, {}, {})).toEqual([]);
    expect(recentPace('c-sp', plantings, gone, TODAY, 7)).toBeUndefined();
    expect(supplyByCrop(NOW, crops, plantings, [], [], gone, []).spinach?.cut7).toBe(0);
  });
});
