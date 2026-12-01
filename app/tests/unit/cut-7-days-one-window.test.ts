import { describe, expect, it } from 'vitest';
import { harvestTable } from '../../src/summary/drill';
import { cratesLogged } from '../../src/summary/today';
import { supplyByCrop } from '../../src/orders/available';
import { topCropSlugs } from '../../src/share/card';
import type { Row } from '../../src/db/schema';

// hata-78: «crates cut in 7 days» is ONE fact with ONE window: the last 7 Athens calendar days, today included. The per-crop line (orders/available.ts) and the share card used a rolling 168 h, so just after
// Athens midnight they counted a day the tile (and its sheet) no longer counts: the same tab said two numbers. Two fixed instants, either side of the day change (Athens is UTC+2 in December).
const crops = [{ id: 'c', farm_id: 'f', slug: 'spinach' }] as Row[];
const plantings = [{ id: 'p', farm_id: 'f', crop_id: 'c', status: 'growing' }] as Row[];
const h = (crates: string, at: string): Row => ({ id: crates + at, farm_id: 'f', planting_id: 'p', crates_str: crates, harvested_at: at });
const NOON_25 = '2026-11-25T10:00:00Z';                                  // 12:00 on 25 Nov in Athens: inside the window at 23:59 on 1 Dec (25 Nov–1 Dec), outside it at 00:01 on 2 Dec (26 Nov–2 Dec)
const sevenDays = (rows: Row[], now: string) => ({
  tile: cratesLogged(rows, now, 7),
  sheet: harvestTable(rows, plantings, [], crops, now, 7).total,
  line: supplyByCrop(now, crops, plantings, [], [], rows, []).spinach?.cut7,
  card: topCropSlugs(rows, plantings, crops, now, 5).length === 1,
});

describe('every «cut in 7 days» number uses the same window', () => {
  it('23:59 Athens on 1 Dec: a harvest on 25 Nov counts everywhere', () => {
    expect(sevenDays([h('5', NOON_25)], '2026-12-01T21:59:00Z')).toEqual({ tile: 5, sheet: 5, line: 5, card: true });
  });
  it('00:01 Athens on 2 Dec: the same harvest has left the window everywhere (the line used to still count it)', () => {
    expect(sevenDays([h('5', NOON_25)], '2026-12-01T22:01:00Z')).toEqual({ tile: undefined, sheet: undefined, line: 0, card: false });
  });
  it('the first day of the window is whole: 00:30 Athens on 26 Nov counts at 00:01 on 2 Dec, 23:30 Athens on 25 Nov does not', () => {
    const rows = [h('3', '2026-11-25T22:30:00Z'), h('4', '2026-11-25T21:30:00Z')];
    expect(sevenDays(rows, '2026-12-01T22:01:00Z')).toMatchObject({ tile: 3, sheet: 3, line: 3 });
  });
  it('later today counts (as for the tile), a time nobody can read counts for nothing', () => {
    const rows = [h('2', '2026-12-01T23:00:00Z'), h('9', 'soon')];
    expect(sevenDays(rows, '2026-12-01T22:01:00Z')).toMatchObject({ tile: 2, sheet: 2, line: 2 });
  });
});
