import { afterEach, describe, expect, it } from 'vitest';
import { lang, tn } from '../../src/i18n';

// dt-2b: the day word is spelled out and agrees with the number (n = 1 reads «ημέρα», not «1 ημέρες»).
afterEach(() => { lang.value = 'el'; });

describe('Greek day word, singular and plural', () => {
  it('n = 1', () => {
    lang.value = 'el';
    expect(tn('ui.store.age', 1)).toBe('1 ημέρα στην αποθήκη');
    expect(tn('ui.job.late', 1)).toBe('Καθυστερεί 1 ημέρα');
    expect(tn('stock.phi.item', 1, { crop: 'Σπανάκι' })).toBe('Σπανάκι 1 ημέρα');
  });
  it('n = 6 and 3', () => {
    lang.value = 'el';
    expect(tn('ui.store.age', 6)).toBe('6 ημέρες στην αποθήκη');
    expect(tn('ui.job.late', 3)).toBe('Καθυστερεί 3 ημέρες');
    expect(tn('stock.phi.item', 7, { crop: 'Σπανάκι' })).toBe('Σπανάκι 7 ημέρες');
  });
});
