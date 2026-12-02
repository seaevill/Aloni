import { describe, expect, it } from 'vitest';
import { addCustomerOrder, type CustomerOrderInput } from '../../src/orders/customers';
import type { KlouvesOrders } from '../../src/orders/klouves';

const empty: KlouvesOrders = { products: [], weeks: {}, skipped: 0, days: {}, clients: [] };
const base: CustomerOrderInput = { customerId: 'cu1', customerName: 'Μαρία', slug: 'parsley', cropName: 'Μαϊντανός', day: '2026-11-23', crates: '12' };

describe('addCustomerOrder: an own order goes into the same shape the Κλούβες import uses (so «Αύριο φεύγουν» reads it)', () => {
  it('adds the client, a product mapped to the crop, the day line and the week total', () => {
    const r = addCustomerOrder(empty, {}, base);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.orders.clients).toEqual([{ id: 'own:cu1', name: 'Μαρία' }]);
    expect(r.orders.products).toEqual([{ id: 'own-crop:parsley', name: 'Μαϊντανός' }]);
    expect(r.map).toEqual({ 'own-crop:parsley': 'parsley' });
    expect(r.orders.days?.['2026-11-23']?.['own:cu1']).toEqual({ 'own-crop:parsley': 12 });
    expect(r.orders.weeks['2026-11-23']).toEqual({ 'own-crop:parsley': 12 });
  });
  it('adds to an existing line of the same customer, crop and day (never overwrites)', () => {
    const first = addCustomerOrder(empty, {}, base);
    if (!first.ok) throw new Error('x');
    const second = addCustomerOrder(first.orders, first.map, { ...base, crates: '3' });
    if (!second.ok) throw new Error('x');
    expect(second.orders.days?.['2026-11-23']?.['own:cu1']?.['own-crop:parsley']).toBe(15);
    expect(second.orders.weeks['2026-11-23']?.['own-crop:parsley']).toBe(15);
    expect(second.orders.clients).toHaveLength(1);
  });
  it('refuses an unreadable or zero crate number and a day that does not exist (nothing guessed)', () => {
    for (const bad of [{ crates: '' }, { crates: '0' }, { crates: 'x' }, { crates: '2,5' }, { day: '2026-02-30' }, { day: '' }]) {
      expect(addCustomerOrder(empty, {}, { ...base, ...bad }).ok).toBe(false);
    }
  });
});

import { weekCratesByClient } from '../../src/orders/customers';
describe('weekCratesByClient: crates per client in the Monday–Sunday week of a day', () => {
  const orders: KlouvesOrders = { products: [{ id: 'p', name: 'x' }], weeks: {}, skipped: 0, clients: [{ id: 'c1', name: 'A' }, { id: 'own:u', name: 'B' }],
    days: { '2026-11-23': { c1: { p: 2.5 }, 'own:u': { p: 4 } }, '2026-11-25': { c1: { p: 1 } }, '2026-11-30': { c1: { p: 9 } }, '2026-11-22': { c1: { p: 7 } } } };
  it('adds the days of that week only, quarters kept exactly', () => {
    const w = weekCratesByClient(orders, '2026-11-24');
    expect(w.get('c1')).toBe(3.5);
    expect(w.get('own:u')).toBe(4);
  });
  it('a client with no order that week is absent (not 0)', () => {
    expect(weekCratesByClient(orders, '2026-12-08').size).toBe(0);
    expect(weekCratesByClient(undefined, '2026-11-24').size).toBe(0);
  });
});

import { customerWeek } from '../../src/orders/customers';
describe('customerWeek (hata-21): a customer with crates on the dispatch board never reads «—»; an unmatched one reads unknown', () => {
  const orders: KlouvesOrders = { products: [{ id: 'p', name: 'x' }], weeks: {}, skipped: 0,
    clients: [{ id: 'u1', name: 'Πελάτης Α' }, { id: 'own:u2', name: 'Μαρία' }, { id: 'k9', name: 'Εισηγμένος' }],
    days: { '2026-11-23': { u1: { p: 10.5 }, 'own:u2': { p: 4 }, k9: { p: 2 } } } };
  const week = weekCratesByClient(orders, '2026-11-23');
  const own = ['u1', 'u2', 'u3'];
  it('a customer whose orders sit under the plain (imported / Demo) id gets the real number', () => {
    expect(customerWeek(orders, week, 'u1', own)).toEqual({ kind: 'crates', n: 10.5 });
  });
  it('a customer whose orders were typed here (own:) gets the real number', () => {
    expect(customerWeek(orders, week, 'u2', own)).toEqual({ kind: 'crates', n: 4 });
  });
  it('an unmatched customer (no client entry) while unclaimed imported clients exist is unknown, not none', () => {
    expect(customerWeek(orders, week, 'u3', own)).toEqual({ kind: 'unknown' });
  });
  it('escape attempt: a linked customer with nothing this week is «none»; an imported client keeps its own number', () => {
    expect(customerWeek(orders, weekCratesByClient(orders, '2026-12-14'), 'u1', own)).toEqual({ kind: 'none' });
    expect(customerWeek(orders, week, 'k9', own)).toEqual({ kind: 'crates', n: 2 });
  });
  it('with no unclaimed imported clients there is nothing to match against: none', () => {
    expect(customerWeek({ ...orders, clients: [{ id: 'u1', name: 'Α' }] }, week, 'u3', own)).toEqual({ kind: 'none' });
    expect(customerWeek(undefined, new Map(), 'u3', own)).toEqual({ kind: 'none' });
  });
});

import { clientIdOf, ordersOfCustomer } from '../../src/orders/customers';
describe('hata-54: a customer id that already carries `own:` (the season Demo) is not prefixed a second time', () => {
  it('clientIdOf is idempotent; a plain id still gets its prefix', () => {
    expect(clientIdOf('own:season-A')).toBe('own:season-A');
    expect(clientIdOf('cu1')).toBe('own:cu1');
  });
  it('an order typed for a prefixed customer joins that customer\'s client entry (one client, no `own:own:`)', () => {
    const seeded: KlouvesOrders = { products: [{ id: 'd-sp', name: 'Σπανάκι' }], weeks: {}, skipped: 0, days: { '2026-11-23': { 'own:season-A': { 'd-sp': 8 } } }, clients: [{ id: 'own:season-A', name: 'Πελάτης Α' }] };
    const r = addCustomerOrder(seeded, { 'd-sp': 'spinach' }, { customerId: 'own:season-A', customerName: 'Πελάτης Α', slug: 'spinach', cropName: 'Σπανάκι', day: '2026-11-24', crates: '10' });
    if (!r.ok) throw new Error('x');
    expect((r.orders.clients ?? []).map((c) => c.id)).toEqual(['own:season-A']);
    expect(Object.keys(r.orders.days?.['2026-11-24'] ?? {})).toEqual(['own:season-A']);
  });
  it('ordersOfCustomer lists the lines under the own id AND the plain imported id, newest first (what customerWeek sums)', () => {
    const o: KlouvesOrders = { products: [], weeks: {}, skipped: 0, clients: [],
      days: { '2026-11-23': { 'own:season-A': { 'd-sp': 8, x: 1 } }, '2026-11-25': { 'own:u1': { 'own-crop:parsley': 2 }, u1: { 'd-sp': 3 } }, '2026-11-24': { other: { 'd-sp': 9 } } } };
    const map = { 'd-sp': 'spinach', 'own-crop:parsley': 'parsley' };
    expect(ordersOfCustomer(o, map, 'own:season-A')).toMatchObject([{ d: '2026-11-23', slug: 'spinach', n: 8 }]);   // hata-76: each line also names its client and product now (toMatchObject: the same lines, same order)
    expect(ordersOfCustomer(o, map, 'u1')).toMatchObject([{ d: '2026-11-25', slug: 'parsley', n: 2 }, { d: '2026-11-25', slug: 'spinach', n: 3 }]);
  });
});
