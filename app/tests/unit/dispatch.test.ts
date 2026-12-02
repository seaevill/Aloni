import { describe, expect, it } from 'vitest';
import { copyText, dispatchDay, dispatchText, fractionText } from '../../src/orders/dispatch';
import { parseBackup, cratesByCrop, type KlouvesOrders } from '../../src/orders/klouves';
import { unmarkedLoads } from '../../src/orders/gap';
import { addCustomerOrder } from '../../src/orders/customers';
import { lang, tn } from '../../src/i18n';

const backup = JSON.stringify({ app: 'klouves', at: '2026-11-19', data: {
  'klv.db.cfg': { products: [{ id: 'sp', name: 'Σπανάκι' }, { id: 'ro', name: 'Ρόκα' }, { id: 'pa', name: 'Μαϊντανός' }, { id: 'kr', name: 'Κρεμμύδι' }], clients: [{ id: 'c1', name: 'Λαϊκή Νίκαιας' }, { id: 'c2', name: 'Μανάβικο Νίκος' }] },
  'klv.db.day.2026-11-20': { orders: { c1: { sp: 6, ro: 4.5 }, c2: { sp: 3, pa: 2, kr: 0.5 } } },
} });

describe('T10 dispatch', () => {
  it('the copy text is exactly the agreed Greek text', () => {
    lang.value = 'el';
    const p = parseBackup(backup);
    if (!p.ok) throw new Error('parse');
    const clients = dispatchDay(p.orders, {}, '2026-11-20');
    const text = dispatchText(clients, { header: 'Παρασκευή 20/11 – αποστολή', total: (q, n) => tn('dispatch.total', n, { q }) });
    expect(text).toBe('Παρασκευή 20/11 – αποστολή\nΛαϊκή Νίκαιας: Σπανάκι 6 · Ρόκα 4½\nΜανάβικο Νίκος: Σπανάκι 3 · Μαϊντανός 2 · Κρεμμύδι ½\n= 16 κλούβες');
  });
  it('quarters read ¼ ½ ¾ and whole numbers stay whole', () => {
    expect([0.25, 0.5, 0.75, 1, 4.5, 12.25, 3].map(fractionText)).toEqual(['¼', '½', '¾', '1', '4½', '12¼', '3']);
  });
  it('plural: 1 κλούβα, 2 κλούβες', () => {
    lang.value = 'el';
    expect(tn('dispatch.total', 1, { q: '1' })).toBe('= 1 κλούβα');
    expect(tn('dispatch.total', 2, { q: '2' })).toBe('= 2 κλούβες');
  });
  it('an unknown day has no clients; an old import without days has none either', () => {
    const p = parseBackup(backup);
    if (!p.ok) throw new Error('parse');
    expect(dispatchDay(p.orders, {}, '2026-11-21')).toEqual([]);
    expect(dispatchDay({ products: [], weeks: {}, skipped: 0 }, {}, '2026-11-20')).toEqual([]);
  });
  it('share → clipboard → manual', async () => {
    expect(await copyText('x', { share: async () => undefined })).toBe('shared');
    expect(await copyText('x', { share: async () => { throw new Error('no'); }, clipboard: { writeText: async () => undefined } })).toBe('copied');
    expect(await copyText('x', {})).toBe('manual');
    expect(await copyText('x', { share: async () => { const e = new Error('c'); e.name = 'AbortError'; throw e; }, clipboard: { writeText: async () => undefined } })).toBe('cancelled');
  });
  // hata-82: a typed order (`own-crop:spinach`) and a Κλούβες/Demo line (`d-sp`) are the same crop through the map; for one client and day they are ONE row, one load, never two.
  it('hata-82: two product ids of one crop read as one row for the same client and day; an unmapped one stays apart', () => {
    lang.value = 'el';
    const base: KlouvesOrders = { products: [{ id: 'd-sp', name: 'Σπανάκι' }, { id: 'zz', name: 'Άγνωστο' }], weeks: {}, skipped: 0, clients: [{ id: 'own:a', name: 'Α' }], days: { '2026-12-03': { 'own:a': { 'd-sp': 8, zz: 1 } } } };
    const r = addCustomerOrder(base, { 'd-sp': 'spinach' }, { customerId: 'a', customerName: 'Α', slug: 'spinach', cropName: 'Σπανάκι', day: '2026-12-03', crates: '2' });
    if (!r.ok) throw new Error('add');
    const clients = dispatchDay(r.orders, r.map, '2026-12-03');
    expect(clients).toHaveLength(1);
    const sp = clients[0]!.items.filter((i) => i.slug === 'spinach');
    expect(sp).toHaveLength(1);
    expect(sp[0]!.qty).toBe(10);
    expect(clients[0]!.items.filter((i) => i.slug === undefined)).toHaveLength(1);
    expect(clients[0]!.total).toBe(11);
    expect(dispatchText(clients, { header: 'H', total: (q) => q })).toBe('H\nΑ: Σπανάκι 10 · Άγνωστο 1\n11');
    expect(unmarkedLoads(clients, '2026-12-03', {})).toBe(1);
    expect(cratesByCrop(r.orders.weeks['2026-11-30'], r.map).bySlug.spinach).toBe(2);
  });
});
