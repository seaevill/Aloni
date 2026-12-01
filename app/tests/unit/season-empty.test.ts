import { describe, expect, it } from 'vitest';
import { isEmptySeason, seasonMonths } from '../../src/summary/season-calendar';
import type { Row } from '../../src/db/schema';

const planting = (id: string, sown_on: string): Row => ({ id, farm_id: 'f', crop_id: 'c', sown_on }) as Row;

describe('dt-8 (62): a crop with no records is ONE line', () => {
  it('nothing on record: empty', () => { expect(isEmptySeason(seasonMonths('f', 'c', [], []))).toBe(true); });
  it('a sowing in a month: not empty (the month cards show)', () => { expect(isEmptySeason(seasonMonths('f', 'c', [planting('p', '2026-03-10')], []))).toBe(false); });
  it('a record with an unreadable date still counts: not empty, the «άγνωστο» line must show', () => { expect(isEmptySeason(seasonMonths('f', 'c', [planting('p', 'garbage')], []))).toBe(false); });
  it('another crop or another farm does not make this one non-empty', () => {
    const other = { id: 'q', farm_id: 'f', crop_id: 'other', sown_on: '2026-03-10' } as Row;
    expect(isEmptySeason(seasonMonths('f', 'c', [other], []))).toBe(true);
  });
});
