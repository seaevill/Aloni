import { afterEach, describe, expect, it } from 'vitest';
import { ensureAllLangs, lang, t } from '../../src/i18n';
await ensureAllLangs();
afterEach(() => { lang.value = 'el'; });

// hata-75 (security F6): the backup file holds MORE than workers' names (repo/backup.ts: every farm table + the Money ledger + photos). The warning must say so in plain words,
// and say where to keep the file: on the phone in Files, not in e-mail.
const CASES = [
  { l: 'el', words: ['πελατών', 'τηλέφωνα', 'εργατών', 'παραλήπτες', 'Ταμείο', 'ΚΑΕΚ', 'φωτογραφίες', 'Αρχεία', 'e-mail'] },
  { l: 'tr', words: ['müşteri', 'telefon', 'işçi', 'alıcı', 'Kasa', 'ΚΑΕΚ', 'fotoğraf', 'Dosyalar', 'e-posta'] },
  { l: 'en', words: ['clients', 'phone numbers', 'workers', 'receivers', 'Money', 'ΚΑΕΚ', 'photos', 'Files', 'e-mail'] },
] as const;

describe('the backup warning lists what the file holds (hata-75)', () => {
  for (const { l, words } of CASES) {
    it(`${l}: clients, phones, workers, receivers, the money book, ΚΑΕΚ, photos, and where to keep it`, () => {
      lang.value = l;
      const said = t('backup.sensitive');
      for (const w of words) expect(said, `${l} must mention «${w}»`).toContain(w);
    });
  }
  it('it no longer claims the file holds only workers’ names, and never promises «safe»', () => {
    for (const l of ['el', 'tr', 'en'] as const) {
      lang.value = l;
      expect(t('backup.sensitive')).not.toMatch(/Περιέχει ονόματα εργατών\.|İşçilerin adlarını içerir|contains workers’ names|Güvenli|\bsafe\b/);
    }
  });
});
