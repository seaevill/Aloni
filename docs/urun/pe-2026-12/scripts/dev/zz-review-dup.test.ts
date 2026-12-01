// REVIEW SCRATCH (not for commit): shows that two screens can state different numbers for the same fact.
import { describe, expect, it } from 'vitest';
import { cutTodayBySlug, nextDay, tomorrowBoard } from '../../src/orders/tomorrow';
import { supplyByCrop } from '../../src/orders/available';
import { storeStock } from '../../src/stock/store-stock';
import { outBySlug } from '../../src/stock/store-out';
import { cratesLogged } from '../../src/summary/today';
import { customerWeek, weekCratesByClient, clientIdOf } from '../../src/orders/customers';
import type { KlouvesOrders } from '../../src/orders/klouves';

const today = '2026-12-07';
const tomorrow = nextDay(today);
const crops = [{ id: 'c1', farm_id: 'f', slug: 'spinach' }];
const plantings = [{ id: 'p1', farm_id: 'f', crop_id: 'c1', parcel_id: 'x', status: 'growing' }];
const orders: KlouvesOrders = { products: [{ id: 'k1', name: 'Σπανάκι' }], weeks: {}, skipped: 0, days: { [tomorrow]: { cl1: { k1: 8 } } }, clients: [{ id: 'cl1', name: 'A' }] };
const map = { k1: 'spinach' };

function board(harvests: Array<Record<string, unknown>>) {
  const h = harvests.map((x) => ({ farm_id: 'f', ...x })) as never[];
  const supply = supplyByCrop(`${today}T08:00:00.000Z`, crops, plantings, [], [], h, []);
  return tomorrowBoard(orders, map, supply, cutTodayBySlug(today, h, plantings, crops), tomorrow).rows[0];
}
function sheet(harvests: Array<Record<string, unknown>>, outs = {}) {
  const h = harvests.map((x) => ({ farm_id: 'f', ...x })) as never[];
  const line = storeStock(today, h, plantings, crops, {}, outBySlug(outs)).find((l) => l.slug === 'spinach');
  const inStore = line !== undefined && line.store > 0 ? line.left : undefined;      // TomorrowSheet.tsx:36
  return inStore === undefined ? 'unknown' : inStore >= 8 ? 'enough' : `short ${8 - inStore}`;   // TomorrowSheet.tsx:49-50
}

describe('Loads line/board vs crop sheet: same crop, same day, two verdicts', () => {
  it('10 crates cut YESTERDAY into the store: board says «missing 8», the sheet it opens says «covered from the store»', () => {
    const h = [{ id: 'h1', planting_id: 'p1', crates_str: '10', harvested_at: '2026-12-06T08:00:00Z', destination: 'store' }];
    expect(board(h)).toMatchObject({ ordered: 8, cut: 0, gap: 8, state: 'missing' });
    expect(sheet(h)).toBe('enough');
  });
  it('10 crates cut TODAY sent direct: board says «surplus», the sheet says «unknown»', () => {
    const h = [{ id: 'h1', planting_id: 'p1', crates_str: '10', harvested_at: '2026-12-07T07:00:00Z', destination: 'direct' }];
    expect(board(h)).toMatchObject({ cut: 10, state: 'surplus' });
    expect(sheet(h)).toBe('unknown');
  });
  it('marking «Φορτώθηκε» moves the sheet but never the board', () => {
    const h = [{ id: 'h1', planting_id: 'p1', crates_str: '10', harvested_at: '2026-12-07T07:00:00Z', destination: 'store' }];
    const outs = { k: { day: tomorrow, client: 'cl1', slug: 'spinach', crates: 8, at: '' } };
    expect(board(h).state).toBe('surplus');
    expect(sheet(h, outs)).toBe('short 6');           // store 10 − loaded 8 = 2 left against 8 ordered
  });
});

describe('«7 days» on the Παραγγελίες tab: tile vs per-crop line', () => {
  it('a harvest 6 days 19 h ago counts in the crop line but not in the tile', () => {
    const now = '2026-12-07T08:00:00.000Z';                 // 10:00 Athens
    const h = [{ id: 'h1', farm_id: 'f', planting_id: 'p1', crates_str: '5', harvested_at: '2026-11-30T13:00:00Z' }];
    expect(supplyByCrop(now, crops, plantings, [], [], h, []).spinach?.cut7).toBe(5);   // Orders.tsx:126
    expect(cratesLogged(h, now, 7)).toBeUndefined();                                      // OrdersTab.tsx:19 (tile says «unknown»)
  });
});

describe('Customer list vs customer page', () => {
  it('an imported order of a listed customer counts in the list row, but the page lists only own: orders', () => {
    const o: KlouvesOrders = { products: [{ id: 'k1', name: 'x' }], weeks: {}, skipped: 0, days: { [today]: { cust1: { k1: 4 } } }, clients: [{ id: 'cust1', name: 'A' }] };
    const week = weekCratesByClient(o, today);
    expect(customerWeek(o, week, 'cust1', ['cust1'])).toEqual({ kind: 'crates', n: 4 });   // Customers.tsx:44
    const cid = clientIdOf('cust1');
    const mine = Object.entries(o.days ?? {}).flatMap(([, byClient]) => Object.entries(byClient[cid] ?? {}));   // Customers.tsx:90
    expect(mine).toHaveLength(0);
  });
});
