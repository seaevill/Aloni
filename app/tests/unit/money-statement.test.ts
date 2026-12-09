import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import { DEMO_FARM_ID } from '../../src/config';
import { appendMoney, type MoneyEntry } from '../../src/money/ledger';
import { statement, type Delivery } from '../../src/money/statement';
import { loadStatement } from '../../src/money/statement-load';
import { newDb, TEST_FARM_ID as F } from '../helpers/factories';

const AT = '2026-12-01T08:00:00Z';
const sale = (id: string, day: string, cents: number, over: Partial<MoneyEntry> = {}): MoneyEntry =>
  ({ id, day, dir: 'in', category: 'sale', cents, note: '', at: AT, customer: 'c1', ...over });
const del = (when: string, crop: string, crates: number): Delivery => ({ when, crop, crates });
const run = (deliveries: Delivery[], ledger: MoneyEntry[], from = '2026-12-01', to = '2026-12-31') => {
  const r = statement({ customer: 'c1', from, to, deliveries, ledger });
  if (!r.ok) throw new Error(r.reason);
  return r;
};

describe('statement: crates per day, known price, payments, open balance', () => {
  it('a delivery with a matching priced sale shows crates, unit price and amount; an unpaid one is open', () => {
    const r = run([del('2026-12-02', 'lettuce', 4)], [sale('s1', '2026-12-02', 1000, { crop: 'lettuce', crates: 4, owed: true })]);
    expect(r.lines).toEqual([{ day: '2026-12-02', crop: 'lettuce', crates: 4, priced: true, unitCents: 250, cents: 1000 }]);
    expect(r).toMatchObject({ knownCents: 1000, paidCents: 0, openCents: 1000, unpricedLines: 0, payments: [] });
  });
  it('no price is «unpriced», never 0: the amount is missing, it is not summed, and the balance says «at least»', () => {
    const r = run([del('2026-12-02', 'lettuce', 4), del('2026-12-03', 'dill', 2)], [sale('s1', '2026-12-02', 1000, { crop: 'lettuce', crates: 4, owed: true })]);
    const dill = r.lines.find((l) => l.crop === 'dill');
    expect(dill).toEqual({ day: '2026-12-03', crop: 'dill', crates: 2, priced: false });
    expect(dill && 'cents' in dill).toBe(false);
    expect(r).toMatchObject({ knownCents: 1000, openCents: 1000, unpricedLines: 1, unpricedCrates: 2 });
  });
  it('a paid sale is a payment on its day and leaves nothing open', () => {
    const r = run([del('2026-12-02', 'lettuce', 4)], [sale('s1', '2026-12-02', 1000, { crop: 'lettuce', crates: 4 })]);
    expect(r.payments).toEqual([{ day: '2026-12-02', cents: 1000 }]);
    expect(r).toMatchObject({ paidCents: 1000, openCents: 0 });
  });
  it('a sale with no delivery line is still a line (the book is never dropped); a total that does not split per crate has no unit price', () => {
    const r = run([], [sale('s1', '2026-12-05', 1001, { crop: 'dill', crates: 3, owed: true })]);
    expect(r.lines).toEqual([{ day: '2026-12-05', crop: 'dill', crates: 3, priced: true, cents: 1001 }]);
    expect(r.openCents).toBe(1001);
  });
  it('a matched delivery: a total that splits per crate gives the unit price, one that does not gives none (never rounded)', () => {
    const r = run([del('2026-12-02', 'dill', 3), del('2026-12-02', 'lettuce', 4)],
      [sale('s1', '2026-12-02', 1001, { crop: 'dill', crates: 3, owed: true }), sale('s2', '2026-12-02', 1000, { crop: 'lettuce', crates: 4, owed: true })]);
    expect(r.lines.find((l) => l.crop === 'dill')).toEqual({ day: '2026-12-02', crop: 'dill', crates: 3, priced: true, cents: 1001 });
    expect('unitCents' in (r.lines.find((l) => l.crop === 'dill') ?? {})).toBe(false);
    expect(r.lines.find((l) => l.crop === 'lettuce')).toMatchObject({ unitCents: 250, cents: 1000 });
  });
  it('the balance covers only [from, to]: an older unpaid sale outside the range is NOT carried in', () => {
    const r = run([], [sale('old', '2026-11-20', 5000, { owed: true }), sale('in', '2026-12-02', 700, { owed: true })]);
    expect(r).toMatchObject({ knownCents: 700, openCents: 700 });
    expect(run([], [sale('old', '2026-11-20', 5000, { owed: true })]).openCents).toBe(0);
  });
  it('a sale is never used for a different crop, day or crate count (no guessed price)', () => {
    const rows = [sale('s1', '2026-12-02', 1000, { crop: 'dill', crates: 4, owed: true })];
    expect(run([del('2026-12-02', 'lettuce', 4)], rows).unpricedLines).toBe(1);
    expect(run([del('2026-12-03', 'dill', 4)], rows).unpricedLines).toBe(1);
    expect(run([del('2026-12-02', 'dill', 5)], rows).unpricedLines).toBe(1);
  });
  it('amending and cancelled rows: the newest amendment counts, a void row does not', () => {
    const first = sale('s1', '2026-12-02', 1000, { crop: 'lettuce', crates: 4, owed: true });
    const amend = sale('s2', '2026-12-02', 1200, { crop: 'lettuce', crates: 4, owed: true, amends: 's1', at: '2026-12-02T09:00:00Z' });
    expect(run([del('2026-12-02', 'lettuce', 4)], [first, amend]).knownCents).toBe(1200);
    const voided = { ...amend, id: 's3', amends: 's2', void: true as const, at: '2026-12-02T10:00:00Z' };
    expect(run([del('2026-12-02', 'lettuce', 4)], [first, amend, voided])).toMatchObject({ knownCents: 0, unpricedLines: 1 });
  });
  it('only this customer and only the range; the range edges are included', () => {
    const r = run([del('2026-11-30', 'dill', 1), del('2026-12-01', 'dill', 1), del('2026-12-31', 'dill', 1), del('2027-01-01', 'dill', 1)],
      [sale('s1', '2026-12-04', 500, { customer: 'c2' }), sale('s2', '2026-12-01', 700, { owed: true })]);
    expect(r.lines.map((l) => l.day)).toEqual(['2026-12-01', '2026-12-01', '2026-12-31']);
    expect(r.knownCents).toBe(700);
  });
  it('an upside-down or unreadable range is refused', () => {
    expect(statement({ customer: 'c1', from: '2026-12-09', to: '2026-12-01', deliveries: [], ledger: [] })).toEqual({ ok: false, reason: 'range' });
    expect(statement({ customer: 'c1', from: '2026-02-30', to: '2026-12-01', deliveries: [], ledger: [] })).toEqual({ ok: false, reason: 'range' });
  });
  it('all sums are whole cents (no float drift)', () => {
    const rows = Array.from({ length: 10 }, (_, i) => sale(`s${i}`, '2026-12-02', 10, { owed: true }));
    expect(run([], rows).openCents).toBe(100);
  });
});

describe('statement: the day is the Athens day, not the UTC day', () => {
  it('22:30 UTC in winter (00:30 in Athens) is the next day; 21:30 UTC (23:30) is not', () => {
    const d = [del('2026-12-08T22:30:00Z', 'dill', 1), del('2026-12-08T21:30:00Z', 'dill', 1)];
    expect(run(d, [], '2026-12-09', '2026-12-09').lines.map((l) => l.day)).toEqual(['2026-12-09']);
    expect(run(d, [], '2026-12-08', '2026-12-08').lines.map((l) => l.day)).toEqual(['2026-12-08']);
  });
  it('in summer time the boundary is 21:00 UTC', () => {
    const d = [del('2026-07-08T21:30:00Z', 'dill', 1), del('2026-07-08T20:30:00Z', 'dill', 1)];
    expect(run(d, [], '2026-07-09', '2026-07-09').lines).toHaveLength(1);
  });
  it('a time that cannot be read is counted as skipped, never put on a guessed day', () => {
    expect(run([del('soon', 'dill', 1)], []).skipped).toBe(1);
  });
});

describe('loadStatement: the Demo farm and the real farm never mix', () => {
  it('each farm gets only its own orders and ledger, also with the same customer id', async () => {
    const db = await newDb();
    for (const [farm, crates] of [[F, '3'], [DEMO_FARM_ID, '9']] as const) {
      await db.crops.put({ id: `crop-${farm}`, farm_id: farm, slug: 'dill', name: 'Dill' });
      await db.customer_orders.put({ id: `o-${farm}`, farm_id: farm, customer_id: 'c1', crop_id: `crop-${farm}`, crates_str: crates, for_day: '2026-12-02', status: 'open', deleted_at: null });
      await appendMoney(db, farm, sale(`s-${farm}`, '2026-12-02', crates === '3' ? 600 : 9000, { crop: 'dill', crates: Number(crates), owed: true }));
    }
    await db.customer_orders.put({ id: 'o-x', farm_id: F, customer_id: 'c1', crop_id: `crop-${F}`, crates_str: '1', for_day: '2026-12-03', status: 'cancelled', deleted_at: null });
    // a crop row of ANOTHER farm must not name a crop of this farm's order (the real order points at a crop id only the Demo farm has)
    await db.crops.put({ id: 'crop-foreign', farm_id: DEMO_FARM_ID, slug: 'dill', name: 'Dill' });
    await db.customer_orders.put({ id: 'o-f', farm_id: F, customer_id: 'c1', crop_id: 'crop-foreign', crates_str: '2', for_day: '2026-12-04', status: 'open', deleted_at: null });
    await appendMoney(db, F, sale('s-f', '2026-12-04', 400, { crop: 'dill', crates: 2, owed: true }));
    const real = await loadStatement(db, F, 'c1', '2026-12-01', '2026-12-31');
    const demo = await loadStatement(db, DEMO_FARM_ID, 'c1', '2026-12-01', '2026-12-31');
    expect(real).toMatchObject({ ok: true, lines: [{ crates: 3, cents: 600 }, { crop: '', crates: 2, priced: false }, { crop: 'dill', crates: 2, priced: true, cents: 400 }], knownCents: 1000, unpricedLines: 1 });
    expect(demo).toMatchObject({ ok: true, lines: [{ crates: 9, cents: 9000 }], knownCents: 9000 });
  });
});
