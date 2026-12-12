import 'fake-indexeddb/auto';
import { afterEach, describe, expect, it } from 'vitest';
import type { Row } from '../../src/db/schema';
import { ensureAllLangs, lang, tn, t } from '../../src/i18n';
import { cropFacts } from '../../src/orders/gap';
import { dispatchDay, dispatchText } from '../../src/orders/dispatch';
import { loadOrders } from '../../src/orders/store';
import { tomorrowBoard } from '../../src/orders/tomorrow';
import { putLocal } from '../../src/repo';
import { READINESS_KEY } from '../../src/settings/readiness';
import { storeStock } from '../../src/stock/store-stock';
import { factsText } from '../../src/ui/LoadFacts';
import { TEST_FARM_ID as F, newDb } from '../helpers/factories';

// op-3e (B5, B6, singular/plural): crates with no destination are SAID next to the store figure (never 0, never added to the store); an order whose crop row is missing is called «άγνωστο είδος», never by its raw id, and its crates stay in the «not counted» count;
// order lines say «είδος/είδη» (the glossary keeps «προϊόν» for plant-protection products). Fictional data only.
await ensureAllLangs();
afterEach(() => { lang.value = 'el'; });
const D = '2026-12-11'; const TODAY = '2026-12-10';
const crops: Row[] = [{ id: 'c-sp', farm_id: F, slug: 'spinach' }];
const plantings: Row[] = [{ id: 'p-sp', farm_id: F, crop_id: 'c-sp', status: 'growing' }];
const h = (id: string, at: string, crates: string, destination?: string): Row => ({ id, farm_id: F, planting_id: 'p-sp', harvested_at: at, crates_str: crates, ...(destination ? { destination } : {}) });
const lineOf = (hs: Row[]) => storeStock(TODAY, hs, plantings, crops, {}, {}).find((l) => l.slug === 'spinach')!;

describe('B5 crates with no destination are named next to «στην αποθήκη»', () => {
  const six30 = lineOf([h('1', `${TODAY}T05:00:00Z`, '6', 'store'), h('2', `${TODAY}T05:10:00Z`, '30')]);
  it('CropFacts carries the 30; the store figure stays 6 (the 30 are not added)', () => {
    const f = cropFacts('spinach', 20, 36, six30, undefined);
    expect(f.unknownDestination).toBe(30);
    expect(f.inStore).toBe(6);
  });
  it('the sentence says it in Greek, tr and en', () => {
    const f = cropFacts('spinach', 20, 36, six30, undefined);
    expect(factsText(f)).toBe('Παραγγέλθηκαν 20 · στην αποθήκη: 6 · 30\u00A0χωρίς προορισμό · σήμερα κόπηκαν 36');
    lang.value = 'tr'; expect(factsText(f)).toContain('30\u00A0varış yeri yok');
    lang.value = 'en'; expect(factsText(f)).toContain('30\u00A0no destination');
  });
  it('no store record at all, only crates without destination: «άγνωστο» and the 30 are both said (never «0»)', () => {
    const f = cropFacts('spinach', 20, 30, lineOf([h('2', `${TODAY}T05:10:00Z`, '30')]), undefined);
    expect(f.inStore).toBeUndefined();
    expect(factsText(f)).toBe('Παραγγέλθηκαν 20 · στην αποθήκη: άγνωστο · 30\u00A0χωρίς προορισμό · σήμερα κόπηκαν 30');
  });
  it('escape: when every crate has a destination, the fact is absent and the sentence is the old one', () => {
    const f = cropFacts('spinach', 20, 6, lineOf([h('1', `${TODAY}T05:00:00Z`, '6', 'store')]), undefined);
    expect(Object.keys(f)).not.toContain('unknownDestination');
    expect(factsText(f)).toBe('Παραγγέλθηκαν 20 · στην αποθήκη: 6 · σήμερα κόπηκαν 6');
  });
});

describe('B6 a server order whose crop row is missing: «άγνωστο είδος», never the raw id; its crates stay in the «not counted» count', () => {
  async function phone() {
    const db = await newDb();
    await putLocal(db, READINESS_KEY, { migration: '0037' });
    await db.crops.put({ id: 'c-sp', farm_id: F, slug: 'spinach', name: 'Σπανάκι' });
    await db.customers.put({ id: 'cu1', farm_id: F, name: 'Μαρία', deleted_at: null });
    await db.customer_orders.bulkPut([
      { id: 'o1', farm_id: F, customer_id: 'cu1', crop_id: 'c-sp', crates_str: '5', for_day: D, status: 'open', deleted_at: null },
      { id: 'o2', farm_id: F, customer_id: 'cu1', crop_id: 'c-missing-77', crates_str: '9', for_day: D, status: 'open', deleted_at: null },
    ]);
    return loadOrders(db, F);
  }
  it('the dispatch line is flagged lost, keeps its 9 crates, and counts as one unmapped item (not 0, not dropped)', async () => {
    const { orders, map } = await phone();
    const items = dispatchDay(orders, map, D).flatMap((c) => c.items);
    const lost = items.filter((i) => i.slug === undefined);
    expect(lost.map((i) => ({ qty: i.qty, lost: i.lost }))).toEqual([{ qty: 9, lost: true }]);
    expect(tomorrowBoard(orders, map, D)).toMatchObject({ unmapped: 1, ordered: { spinach: 5 } });
  });
  it('the driver text names it «άγνωστο είδος» (and not the raw id) when the label is given', async () => {
    const { orders, map } = await phone();
    const txt = dispatchText(dispatchDay(orders, map, D), { header: 'H', total: (q) => q, unknownName: t('dispatch.unknownCrop') });
    expect(txt).toContain('άγνωστο είδος 9');
    expect(txt).not.toContain('c-missing-77');
    expect(txt).toContain('Σπανάκι 5');     // a normal line keeps its name
  });
  it('escape: an ordinary unmapped product from a Κλούβες backup keeps its own name (only a missing crop ROW is «unknown»)', () => {
    const o = { products: [{ id: 'p2', name: 'Κάτι άγνωστο' }], weeks: {}, skipped: 0, days: { [D]: { c1: { p2: 3 } } }, clients: [{ id: 'c1', name: 'Μαρία' }] };
    const [item] = dispatchDay(o, {}, D)[0]!.items;
    expect(item).toMatchObject({ name: 'Κάτι άγνωστο', slug: undefined });
    expect(item!.lost).toBeUndefined();
  });
});

describe('«είδος/είδη», never «προϊόν/προϊόντα», in the order-line notes (n = 1 and n = 2)', () => {
  it.each([['tomorrow.unmapped', 1, '1 είδος χωρίς αντιστοίχιση καλλιέργειας δεν εμφανίζεται παραπάνω.'], ['tomorrow.unmapped', 2, '2 είδη χωρίς αντιστοίχιση καλλιέργειας δεν εμφανίζονται παραπάνω.'], ['orders.unmapped', 1, 'Δεν μετριέται: 1 είδος χωρίς αντιστοίχιση.'], ['orders.unmapped', 2, 'Δεν μετριέται: 2 είδη χωρίς αντιστοίχιση.']] as const)('el %s n=%i', (key, n, want) => {
    expect(tn(key, n)).toBe(want);
  });
  it.each(['tr', 'en'] as const)('%s has its own words', (l) => {
    lang.value = l;
    expect(tn('orders.unmapped', 1)).toMatch(l === 'en' ? /1 item/ : /1 ürün çeşidi/);
    expect(tn('orders.unmapped', 2)).toMatch(l === 'en' ? /2 items/ : /2 ürün çeşidi/);
    expect(tn('tomorrow.unmapped', 1)).toMatch(l === 'en' ? /1 item .* is not shown/ : /1 ürün çeşidi/);
    expect(tn('tomorrow.unmapped', 2)).toMatch(l === 'en' ? /2 items .* are not shown/ : /2 ürün çeşidi/);
  });
  it('the Greek singular/plural texts never contain «προϊόν»', () => {
    for (const k of ['tomorrow.unmapped', 'orders.unmapped'] as const) for (const n of [1, 2]) expect(tn(k, n).normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()).not.toContain('προιον');
    expect(t('dispatch.unknownCrop')).toBe('άγνωστο είδος');
  });
});
