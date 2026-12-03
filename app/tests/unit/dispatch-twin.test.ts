import { describe, expect, it } from 'vitest';
import { dispatchDay } from '../../src/orders/dispatch';
import { addCustomerOrder } from '../../src/orders/customers';
import type { KlouvesOrders } from '../../src/orders/klouves';

// hata-86: the same order typed in Aloni (client `own:c1`) and present in the Κλούβες import (client `c1`) is counted by both. The app cannot know which is right, so it only SHOWS the possible double: both numbers stay as they are.
const imported: KlouvesOrders = { products: [{ id: 'sp', name: 'Σπανάκι' }, { id: 'ro', name: 'Ρόκα' }], clients: [{ id: 'c1', name: 'Λαϊκή' }, { id: 'c2', name: 'Νίκος' }], weeks: {}, skipped: 0, days: { '2026-11-20': { c1: { sp: 6 }, c2: { ro: 2 } } } };
const map = { sp: 'spinach', ro: 'rocket' };
const typed = (slug: string, day = '2026-11-20', id = 'c1') => {
  const r = addCustomerOrder(imported, map, { customerId: id, customerName: 'Λαϊκή', slug, cropName: slug === 'spinach' ? 'Σπανάκι' : 'Ρόκα', day, crates: '6' });
  if (!r.ok) throw new Error('add'); return r;
};

describe('hata-86 possible double count in the dispatch', () => {
  it('the same customer, day and crop typed here and imported: both cards say so, both numbers stay', () => {
    const r = typed('spinach');
    const cards = dispatchDay(r.orders, r.map, '2026-11-20');
    const own = cards.find((c) => c.clientId === 'own:c1'); const klv = cards.find((c) => c.clientId === 'c1');
    expect(own?.twin).toBe(true); expect(klv?.twin).toBe(true);
    expect(own?.source).toBe('phone'); expect(klv?.source).toBe('klouves');
    expect([own?.total, klv?.total]).toEqual([6, 6]);            // nothing merged, nothing dropped
  });
  it('escape attempts: a different crop, a different day, a different customer or no crop link is NOT marked', () => {
    const other = typed('rocket'); expect(dispatchDay(other.orders, other.map, '2026-11-20').some((c) => c.twin)).toBe(false);
    const day = typed('spinach', '2026-11-21'); expect(dispatchDay(day.orders, day.map, '2026-11-21').some((c) => c.twin)).toBe(false);
    const cust = typed('spinach', '2026-11-20', 'c2'); expect(dispatchDay(cust.orders, cust.map, '2026-11-20').some((c) => c.twin)).toBe(false);
    const r = typed('spinach'); const unmapped = { ...r.map }; delete unmapped.sp;
    expect(dispatchDay(r.orders, unmapped, '2026-11-20').some((c) => c.twin)).toBe(false);   // no crop link: cannot be compared, so nothing is claimed
  });
  it('a client typed here with no import twin, and an import with no typed twin, carry no mark', () => {
    expect(dispatchDay(imported, map, '2026-11-20').every((c) => !c.twin)).toBe(true);
  });
});
