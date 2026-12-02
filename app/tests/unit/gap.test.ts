import { describe, expect, it } from 'vitest';
import { cropFacts, loadFacts, noCutSlugs, unmarkedLoads } from '../../src/orders/gap';
import { storeStock } from '../../src/stock/store-stock';
import { outBySlug, type OutRecord } from '../../src/stock/store-out';
import type { CropSupply } from '../../src/orders/available';
import type { DispatchClient } from '../../src/orders/dispatch';
import type { Row } from '../../src/db/schema';

// hata-67 (council Q2): ONE function feeds the board, the crop sheet and the Σήμερα line. It returns per-crop FACTS (ordered · in store · cut today) and no shortfall number until Bora chooses the formula.
const crops: Row[] = [{ id: 'c1', farm_id: 'f', slug: 'spinach' }];
const plantings: Row[] = [{ id: 'p1', farm_id: 'f', crop_id: 'c1' }];
const harvest = (at: string, n: string, destination: string): Row => ({ id: `${at}${destination}`, farm_id: 'f', planting_id: 'p1', harvested_at: at, crates_str: n, destination });
const supply = (over: Partial<CropSupply> = {}): CropSupply => ({ slug: 'spinach', free: 1, held: 0, unknown: 0, cut7: 0, noTime: 0, ...over });
const TODAY = '2026-11-20';
const stockOf = (hs: Row[], outs: Record<string, OutRecord> = {}) => storeStock(TODAY, hs, plantings, crops, {}, outBySlug(outs));
const factsOf = (hs: Row[], ordered: number, cutToday: number, outs: Record<string, OutRecord> = {}) => loadFacts({ ordered: { spinach: ordered }, cutToday: { spinach: cutToday }, store: stockOf(hs, outs), supply: { spinach: supply() } })[0];

describe('hata-67 D1: the same crop and day gives ONE set of facts', () => {
  it('10 crates cut yesterday into the store and 8 ordered for tomorrow: ordered 8, in store 10, cut today 0 (no «missing 8» and no «covered» verdict)', () => {
    const f = factsOf([harvest('2026-11-19T08:00:00Z', '10', 'store')], 8, 0);
    expect(f).toEqual({ slug: 'spinach', ordered: 8, inStore: 10, cutToday: 0, noCut: false });
    expect(Object.keys(f!).sort()).toEqual(['cutToday', 'inStore', 'noCut', 'ordered', 'slug']);   // no gap / state / shortfall field exists to be shown
  });
  it('10 cut today with direct dispatch: nothing is in the store (unknown, never 0 and never «surplus»), cut today is 10', () => {
    const f = factsOf([harvest('2026-11-20T08:00:00Z', '10', 'dispatch')], 8, 10);
    expect(f).toMatchObject({ ordered: 8, inStore: undefined, cutToday: 10 });
  });
  it('after «Φορτώθηκε 8» the store fact goes down by 8 and the ordered fact stays: the facts move together, from the one function', () => {
    const outs = { 'd|c|spinach': { day: '2026-11-21', client: 'c', slug: 'spinach', crates: 8, at: '2026-11-20T10:00:00Z' } };
    const f = factsOf([harvest('2026-11-19T08:00:00Z', '10', 'store')], 8, 0, outs);
    expect(f).toMatchObject({ ordered: 8, inStore: 2, cutToday: 0 });
  });
  it('a crop with ordered 0 but cut today stays visible; a crop with neither is dropped; rows are sorted by slug', () => {
    const rows = loadFacts({ ordered: { rocket: 4 }, cutToday: { spinach: 3 }, store: [], supply: {} });
    expect(rows.map((r) => r.slug)).toEqual(['rocket', 'spinach']);
    expect(loadFacts({ ordered: { rocket: 0 }, cutToday: {}, store: [], supply: {} })).toEqual([]);
  });
});

describe('hata-67 (d): crops whose plantings are ALL held or unknown are named; held/unknown never count as supply', () => {
  it.each([[{ free: 0, held: 2 }, true], [{ free: 0, unknown: 1 }, true], [{ free: 1, held: 3, unknown: 2 }, false], [{ free: 0 }, false]])('%j → noCut %s (one free planting means it can be cut; no growing planting is not «held»)', (over, want) => {
    expect(cropFacts('spinach', 5, 0, undefined, supply(over)).noCut).toBe(want);
  });
  it('no supply entry at all is not «held»; only ORDERED crops are named, in slug order', () => {
    expect(cropFacts('spinach', 5, 0, undefined, undefined).noCut).toBe(false);
    const rows = loadFacts({ ordered: { rocket: 2, endive: 1, dill: 0 }, cutToday: {}, store: [], supply: { rocket: supply({ slug: 'rocket', free: 0, held: 1 }), endive: supply({ slug: 'endive', free: 0, unknown: 1 }), dill: supply({ slug: 'dill', free: 0, held: 1 }) } });
    expect(noCutSlugs(rows)).toEqual(['endive', 'rocket']);
  });
});

describe('hata-67 (e): loads of the day that were not marked «Φορτώθηκε»', () => {
  const clients: DispatchClient[] = [
    { clientId: 'a', name: 'Α', total: 10, items: [{ productId: 'sp', name: 'Σπανάκι', qty: 8, slug: 'spinach' }, { productId: 'ro', name: 'Ρόκα', qty: 2, slug: 'rocket' }] },
    { clientId: 'b', name: 'Β', total: 4, items: [{ productId: 'sp', name: 'Σπανάκι', qty: 4, slug: 'spinach' }] },
  ];
  const out = (client: string, slug: string): OutRecord => ({ day: '2026-11-20', client, slug, crates: 1, at: 'x' });
  it('counts every client × crop line without a record; marking some lowers it; all marked = 0; an unmapped product (no crop sheet, so no button) is not counted', () => {
    expect(unmarkedLoads(clients, '2026-11-20', {})).toBe(3);
    expect(unmarkedLoads(clients, '2026-11-20', { '2026-11-20|a|spinach': out('a', 'spinach') })).toBe(2);
    expect(unmarkedLoads(clients, '2026-11-20', { '2026-11-20|a|spinach': out('a', 'spinach'), '2026-11-20|a|rocket': out('a', 'rocket'), '2026-11-20|b|spinach': out('b', 'spinach') })).toBe(0);
    expect(unmarkedLoads([{ clientId: 'a', name: 'Α', total: 1, items: [{ productId: 'x', name: 'Χ', qty: 1, slug: undefined }] }], '2026-11-20', {})).toBe(0);
  });
  it('a record of ANOTHER day does not mark today', () => {
    expect(unmarkedLoads(clients, '2026-11-20', { '2026-11-21|a|spinach': { ...out('a', 'spinach'), day: '2026-11-21' } })).toBe(3);
  });
});
