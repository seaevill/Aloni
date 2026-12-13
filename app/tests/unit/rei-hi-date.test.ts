import { describe, expect, it } from 'vitest';
import { lang, ts } from '../../src/i18n';
import { reiText, reiWhen } from '../../src/ui/ReiLines';

// lp-12: on the Hindi worker page the Hindi line uses the Hindi date style and the Greek original under it the Greek one (never «सोम, 14 दिस॰» inside the Greek line).
const line = { parcelId: 'P', parcel: 'Βόρειο', state: 'running' as const, until: '2026-12-14T07:00:00Z' };
const nb = (s: string | undefined) => (s ?? '').replace(/\u00A0/g, ' ');   // the app joins dates with non-breaking spaces
const HI_DAY = /[ऀ-ॿ]/;   // any Devanagari

describe('worker REI box date style per language line', () => {
  it('Hindi page: the Greek line carries a Greek date, the Hindi line a Hindi one', () => {
    lang.value = 'hi';
    try {
      const [hi, el] = reiWhen(line, ts).split('\n');
      expect(nb(el)).toContain('Επανείσοδος έως Δευ 14 Δεκ, 09:00');
      expect(el).not.toMatch(HI_DAY);   // escape: no Devanagari month or weekday in the Greek original
      expect(hi).toMatch(HI_DAY);
      expect(hi).toContain('09:00');
      expect(reiText(line, ts).split('\n')[1]).not.toMatch(HI_DAY);   // with the field name in front too
    } finally { lang.value = 'el'; }
  });
  it('Greek page: unchanged, one line, Greek date', () => {
    expect(nb(reiWhen(line, ts))).toBe('Επανείσοδος έως Δευ 14 Δεκ, 09:00');
  });
  it('unknown state: no date, unchanged', () => {
    lang.value = 'hi';
    try { expect(nb(reiWhen({ ...line, state: 'unknown', until: '' }, ts).split('\n')[1])).toBe('Επανείσοδος: άγνωστο'); } finally { lang.value = 'el'; }
  });
});
