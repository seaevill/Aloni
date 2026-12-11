import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import { DEMO_FARM_ID } from '../../src/config';
import { draftsKey, copyLastWeek, loadDrafts, addDrafts, confirmDraft, undoConfirm, type OrderDraft, type SourceLine } from '../../src/orders/drafts';
import { loadOrders, saveOrders, ordersKey } from '../../src/orders/store';
import { tomorrowBoard } from '../../src/orders/tomorrow';
import { weekCratesByClient } from '../../src/orders/customers';
import { makeBackup, isDeviceOnlyKey } from '../../src/repo/backup';
import { newDb, TEST_FARM_ID } from '../helpers/factories';

// ar-6a: «Αντιγραφή προηγούμενης εβδομάδας». A DRAFT («πρόχειρο») lives only on this phone (settings, never queued) and is not an order: no board, no week sum, no supply, no income reads it.
const TODAY = '2026-12-09';          // a Wednesday; last week is Mon 2026-11-30 to Sun 2026-12-06
const ids = (): (() => string) => { let i = 0; return () => `d${(i += 1)}`; };
const line = (d: string, slug: string, n: number): SourceLine => ({ d, slug, n });
const draft = (over: Partial<OrderDraft> = {}): OrderDraft => ({ id: 'x1', customerId: 'c1', slug: 'spinach', day: '2026-12-10', crates: 4, ...over });
const EMPTY = { products: [], weeks: {}, skipped: 0, days: {}, clients: [] };

describe('copyLastWeek (pure)', () => {
  it('moves last week\'s lines exactly 7 days on, whole crates, same crop', () => {
    const out = copyLastWeek([line('2026-12-03', 'spinach', 8)], 'c1', TODAY, [], [], ids());
    expect(out).toEqual([{ id: 'd1', customerId: 'c1', slug: 'spinach', day: '2026-12-10', crates: 8 }]);
  });
});
describe('copyLastWeek more', () => {
  it('takes only last week (not this week, not two weeks ago)', () => {
    const out = copyLastWeek([line('2026-11-29', 'rocket', 1), line('2026-12-07', 'rocket', 2), line('2026-12-06', 'rocket', 3)], 'c1', TODAY, [], [], ids());
    expect(out.map((d) => [d.day, d.crates])).toEqual([['2026-12-13', 3]]);
  });
  it('a target day before today is not copied (an order for the past is meaningless)', () => {
    expect(copyLastWeek([line('2026-12-01', 'spinach', 5)], 'c1', TODAY, [], [], ids())).toEqual([]);   // moves to 2026-12-08, before Wed 09
    expect(copyLastWeek([line('2026-12-02', 'spinach', 5)], 'c1', TODAY, [], [], ids())).toHaveLength(1);   // moves to 2026-12-09 = today
  });
  it('never guesses: a fraction or zero is not copied', () => {
    expect(copyLastWeek([line('2026-12-03', 'spinach', 2.5), line('2026-12-04', 'rocket', 0)], 'c1', TODAY, [], [], ids())).toEqual([]);
  });
  it('lines of one crop and day are added up; a draft or a real order that is already there is not copied again (tap twice = same result)', () => {
    const src = [line('2026-12-03', 'spinach', 3), line('2026-12-03', 'spinach', 4), line('2026-12-04', 'rocket', 2), line('2026-12-05', 'parsley', 1)];
    const first = copyLastWeek(src, 'c1', TODAY, [], [line('2026-12-12', 'parsley', 1)], ids());
    expect(first.map((d) => [d.slug, d.day, d.crates])).toEqual([['spinach', '2026-12-10', 7], ['rocket', '2026-12-11', 2]]);
    expect(copyLastWeek(src, 'c1', TODAY, first, [line('2026-12-12', 'parsley', 1)], ids())).toEqual([]);
  });
});

describe('a draft is not an order (kaçma)', () => {
  it('drafts change nothing the board, the week sums or the order loader read', async () => {
    const db = await newDb();
    await saveOrders(db, TEST_FARM_ID, EMPTY, {});
    const before = await loadOrders(db, TEST_FARM_ID);
    await addDrafts(db, TEST_FARM_ID, [draft(), draft({ id: 'x2', slug: 'rocket' })]);
    const after = await loadOrders(db, TEST_FARM_ID);
    expect(after).toEqual(before);
    expect(tomorrowBoard(after.orders, after.map, '2026-12-10')).toEqual({ date: '2026-12-10', ordered: {}, hasOrders: false, unmapped: 0 });
    expect(weekCratesByClient(after.orders, '2026-12-10').size).toBe(0);
  });
  it('drafts stay on the phone: not in a backup, never queued for the server', async () => {
    const db = await newDb();
    await addDrafts(db, TEST_FARM_ID, [draft()]);
    expect(isDeviceOnlyKey(draftsKey(TEST_FARM_ID))).toBe(true);
    const b = await makeBackup(db, { id: TEST_FARM_ID, name: 'T' }, 't');
    expect(b.settings.some((s) => s.key.startsWith('order_drafts:'))).toBe(false);
    expect(await db.outbox.count()).toBe(0);
  });
  it('the Demo farm\'s drafts and the real farm\'s drafts never meet', async () => {
    const db = await newDb();
    await addDrafts(db, DEMO_FARM_ID, [draft({ id: 'demo1' })]);
    await addDrafts(db, TEST_FARM_ID, [draft({ id: 'real1' })]);
    expect((await loadDrafts(db, DEMO_FARM_ID)).map((d) => d.id)).toEqual(['demo1']);
    expect((await loadDrafts(db, TEST_FARM_ID)).map((d) => d.id)).toEqual(['real1']);
    expect(await loadDrafts(db, 'another-farm')).toEqual([]);
  });
  it('a damaged stored value is not a draft', async () => {
    const db = await newDb();
    await db.settings.put({ key: draftsKey(TEST_FARM_ID), value: [{ id: 5 }, null, 'x', draft({ crates: 2.5 }), draft({ id: 'ok' })] });
    expect((await loadDrafts(db, TEST_FARM_ID)).map((d) => d.id)).toEqual(['ok']);
  });
});

describe('«Επιβεβαίωση» makes ONE order, once (phone-only path)', () => {
  const ctx = { server: false, customerName: 'Μαρία', cropName: 'Σπανάκι', cropRows: [], nowIso: '2026-12-09T08:00:00.000Z' };
  it('confirming turns the draft into an order the board counts', async () => {
    const db = await newDb();
    await addDrafts(db, TEST_FARM_ID, [draft()]);
    const r = await confirmDraft(db, TEST_FARM_ID, 'x1', ctx);
    expect(r.ok).toBe(true);
    expect(await loadDrafts(db, TEST_FARM_ID)).toEqual([]);
    const o = await loadOrders(db, TEST_FARM_ID);
    expect(tomorrowBoard(o.orders, o.map, '2026-12-10').ordered).toEqual({ spinach: 4 });
  });
  it('a double tap (all started before any finished) is one order', async () => {
    const db = await newDb();
    await addDrafts(db, TEST_FARM_ID, [draft()]);
    const rs = await Promise.all([confirmDraft(db, TEST_FARM_ID, 'x1', ctx), confirmDraft(db, TEST_FARM_ID, 'x1', ctx), confirmDraft(db, TEST_FARM_ID, 'x1', ctx)]);
    expect(rs.filter((r) => r.ok)).toHaveLength(1);
    const o = await loadOrders(db, TEST_FARM_ID);
    expect(tomorrowBoard(o.orders, o.map, '2026-12-10').ordered).toEqual({ spinach: 4 });          // 4, never 8 or 12
    expect(Object.values(o.orders?.weeks ?? {}).flatMap((w) => Object.values(w))).toEqual([4]);
  });
});

describe('«Αναίρεση» (phone-only path)', () => {
  const ctx = { server: false, customerName: 'Μαρία', cropName: 'Σπανάκι', cropRows: [], nowIso: '2026-12-09T08:00:00.000Z' };
  it('takes the order out again and the draft comes back (a NEW id); no trace in the cancelled list', async () => {
    const db = await newDb();
    await addDrafts(db, TEST_FARM_ID, [draft()]);
    const r = await confirmDraft(db, TEST_FARM_ID, 'x1', ctx);
    if (!r.ok) throw new Error('not confirmed');
    await undoConfirm(db, TEST_FARM_ID, r, ctx);
    const back = await loadDrafts(db, TEST_FARM_ID);
    expect(back).toHaveLength(1);
    expect(back[0]).toMatchObject({ customerId: 'c1', slug: 'spinach', day: '2026-12-10', crates: 4 });
    expect(back[0]?.id).not.toBe('x1');
    const o = await loadOrders(db, TEST_FARM_ID);
    expect(tomorrowBoard(o.orders, o.map, '2026-12-10').hasOrders).toBe(false);
    expect(o.orders?.cancelled ?? []).toEqual([]);
    expect(Object.values(o.orders?.weeks ?? {}).flatMap((w) => Object.values(w)).reduce((a, b) => a + b, 0)).toBe(0);
  });
  it('an undo twice does not bring the draft twice', async () => {
    const db = await newDb();
    await addDrafts(db, TEST_FARM_ID, [draft()]);
    const r = await confirmDraft(db, TEST_FARM_ID, 'x1', ctx);
    if (!r.ok) throw new Error('not confirmed');
    await Promise.all([undoConfirm(db, TEST_FARM_ID, r, ctx), undoConfirm(db, TEST_FARM_ID, r, ctx)]);
    expect(await loadDrafts(db, TEST_FARM_ID)).toHaveLength(1);
  });
  it('a draft that is no longer valid is refused and stays a draft (nothing is written)', async () => {
    const db = await newDb();
    await addDrafts(db, TEST_FARM_ID, [draft({ day: '2026-02-31' })]);
    expect((await confirmDraft(db, TEST_FARM_ID, 'x1', ctx)).ok).toBe(false);
    expect(await loadDrafts(db, TEST_FARM_ID)).toHaveLength(1);
    expect(await db.settings.get(ordersKey(TEST_FARM_ID))).toBeUndefined();
  });
});

describe('«Επιβεβαίωση» on the server path (status stays «open»: no new status)', () => {
  const crop = { id: 'crop-1', farm_id: TEST_FARM_ID, slug: 'spinach' };
  const ctx = { server: true, customerName: 'Μαρία', cropName: 'Σπανάκι', cropRows: [crop], nowIso: '2026-12-09T08:00:00.000Z' };
  it('a double tap writes ONE row, with the draft\'s id, status open', async () => {
    const db = await newDb();
    await addDrafts(db, TEST_FARM_ID, [draft()]);
    const rs = await Promise.all([confirmDraft(db, TEST_FARM_ID, 'x1', ctx), confirmDraft(db, TEST_FARM_ID, 'x1', ctx)]);
    expect(rs.filter((r) => r.ok)).toHaveLength(1);
    const rows = await db.customer_orders.toArray();
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ id: 'x1', status: 'open', crates_str: '4', for_day: '2026-12-10', customer_id: 'c1', crop_id: 'crop-1' });
  });
  it('undo cancels that row with the existing «cancelled» status and brings the draft back', async () => {
    const db = await newDb();
    await addDrafts(db, TEST_FARM_ID, [draft()]);
    const r = await confirmDraft(db, TEST_FARM_ID, 'x1', ctx);
    if (!r.ok) throw new Error('not confirmed');
    await undoConfirm(db, TEST_FARM_ID, r, ctx);
    expect((await db.customer_orders.toArray()).map((x) => x.status)).toEqual(['cancelled']);
    expect(await loadDrafts(db, TEST_FARM_ID)).toHaveLength(1);
  });
  it('a crop the farm does not have: refused, the draft stays', async () => {
    const db = await newDb();
    await addDrafts(db, TEST_FARM_ID, [draft({ slug: 'rocket' })]);
    expect((await confirmDraft(db, TEST_FARM_ID, 'x1', ctx)).ok).toBe(false);
    expect(await loadDrafts(db, TEST_FARM_ID)).toHaveLength(1);
    expect(await db.customer_orders.count()).toBe(0);
  });
});
