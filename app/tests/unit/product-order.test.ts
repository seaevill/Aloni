import { describe, expect, it } from 'vitest';
import { buildLabelUse, withSignOff, type LabelUseInput } from '../../src/labels/label-use';
import { orderProducts } from '../../src/spray/productOrder';
import type { Row } from '../../src/db/schema';

// ev-40: the order of the products in the spray form is ONLY an order: nothing leaves the list, nothing is chosen, and «signed» is whatever `signedUseOf` says (no second sign-off logic).
const F = 'farm'; const now = '2026-11-20T10:00:00.000Z';
const field = (text: string) => ({ notOnLabel: false, text });
const use = (productId: string, cropId: string, over: Partial<LabelUseInput> = {}): LabelUseInput => ({ productId, cropId, target: '', source: '', kind: 'single', unit: 'ml/str', doseMin: field('0,025'), doseMax: field(''), phi: field('7'), rei: field('24'), maxApps: field('3'), ...over });
const label = (productId: string, cropId: string, signed: boolean, over: Partial<LabelUseInput> = {}): Row => {
  const r = buildLabelUse(use(productId, cropId, over), F, now, `lu-${productId}-${cropId}`); if (!r.ok) throw new Error('setup');
  return signed ? withSignOff(r.row, 'Agronomist', '2026-11-17', now)! : r.row;
};
const prod = (id: string, type: string): Row => ({ id, farm_id: F, name: id, type });
const P = [prod('a-unsigned', 'fungicide'), prod('b-none', 'insecticide'), prod('c-signed', 'fungicide'), prod('d-fert', 'fertiliser'), prod('e-signed-fert', 'fertiliser'), prod('f-other-crop', 'herbicide'), prod('g-signed', 'insecticide')];
const L = [label('a-unsigned', 'spinach', false), label('c-signed', 'spinach', true), label('e-signed-fert', 'spinach', true), label('f-other-crop', 'rocket', true), label('g-signed', 'spinach', true)];
const ids = (rows: Row[]) => rows.map((p) => p.id);

describe('orderProducts', () => {
  it('a signed label for the chosen crop first (in the old order), the others after them, the fertilisers apart; nothing is lost', () => {
    const o = orderProducts(P, L, 'spinach');
    expect(ids(o.main)).toEqual(['c-signed', 'g-signed', 'a-unsigned', 'b-none', 'f-other-crop']);
    expect(ids(o.fertilisers)).toEqual(['d-fert', 'e-signed-fert']);          // a signed fertiliser stays in the fertiliser group
    expect([...ids(o.main), ...ids(o.fertilisers)].sort()).toEqual(ids(P).sort());
  });
  it('with no planting chosen nothing counts as signed: the old order, fertilisers apart', () => {
    const o = orderProducts(P, L, undefined);
    expect(ids(o.main)).toEqual(['a-unsigned', 'b-none', 'c-signed', 'f-other-crop', 'g-signed']);
  });
  it('escape attempts: an UNSIGNED, a CHANGED-after-signing, an INCOMPLETE and a DELETED label never move a product up', () => {
    const signedThenEdited = { ...label('a-unsigned', 'spinach', true), dose_min: '0.05' };   // the approval no longer covers the values
    const incomplete = label('b-none', 'spinach', false, { maxApps: field('') });   // an incomplete label cannot even be signed
    const deleted = { ...label('f-other-crop', 'spinach', true), deleted_at: now };
    const o = orderProducts(P, [signedThenEdited, incomplete, deleted, label('g-signed', 'spinach', true)], 'spinach');
    expect(ids(o.main)[0]).toBe('g-signed');
    expect(ids(o.main).slice(1)).toEqual(['a-unsigned', 'b-none', 'c-signed', 'f-other-crop']);
  });
  it('a label of another crop does not count', () => {
    expect(ids(orderProducts(P, [label('f-other-crop', 'rocket', true)], 'spinach').main)).toEqual(ids(P.filter((p) => p.type !== 'fertiliser')));
  });
});
