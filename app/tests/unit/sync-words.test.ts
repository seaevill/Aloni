import { afterEach, describe, expect, it } from 'vitest';
import { ensureAllLangs, lang, t, tn } from '../../src/i18n';
await ensureAllLangs();
afterEach(() => { lang.value = 'el'; });

// hata-73: «μη συγχρονισμένα» is jargon. The chip says plainly that something has not been sent yet (docs/i18n/glossary-el.md; Greek check REPORT Table C row 25).
describe('the sync chip words (hata-73)', () => {
  it('Greek: plain words, singular and plural', () => {
    expect(tn('sync.pending', 1)).toBe('1 δεν έχει σταλεί ακόμα');
    expect(tn('sync.pending', 5)).toBe('5 δεν έχουν σταλεί ακόμα');
    expect(t('sync.waiting')).toBe('Δεν έχει σταλεί τίποτα ακόμα');
  });
  it('Turkish and English', () => {
    lang.value = 'tr';
    expect(tn('sync.pending', 1)).toBe('1 henüz gönderilmedi');
    expect(tn('sync.pending', 5)).toBe('5 henüz gönderilmedi');
    expect(t('sync.waiting')).toBe('Henüz bir şey gönderilmedi');
    lang.value = 'en';
    expect(tn('sync.pending', 5)).toBe('5 not sent yet');
    expect(t('sync.waiting')).toBe('Nothing sent yet');
  });
  it('the old jargon is gone from the chip words in every language that has them', () => {
    for (const l of ['el', 'tr', 'en'] as const) {
      lang.value = l;
      const said = [tn('sync.pending', 1), tn('sync.pending', 3), t('sync.waiting')].join(' | ');
      expect(said).not.toMatch(/συγχρονισμ|senkron|eşitlen|synced|sync/i);
    }
  });
});
