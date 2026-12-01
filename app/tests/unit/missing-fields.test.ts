import { describe, expect, it } from 'vitest';
import { missingKeys } from '../../src/ui/missing';

// hata-55: the «fill in what is missing» message names ONLY the fields that really are missing, in the form's own order.
describe('missingKeys', () => {
  const order = ['plantings', 'product', 'worker', 'plannedFor', 'dose', 'doseUnit'] as const;
  it('lists only the fields whose error is set, in the given order', () => {
    expect(missingKeys({ plantings: false, product: false, worker: false, plannedFor: false, dose: true, doseUnit: true }, order)).toEqual(['dose', 'doseUnit']);
    expect(missingKeys({ doseUnit: true, product: true }, order)).toEqual(['product', 'doseUnit']);
  });
  it('lists nothing when nothing is missing, and ignores keys outside the order', () => {
    expect(missingKeys({ plantings: false, label: true }, order)).toEqual([]);
    expect(missingKeys({}, order)).toEqual([]);
  });
});
