import { describe, expect, it } from 'vitest';
import { dictionaries, ensureAllLangs } from '../../src/i18n';
await ensureAllLangs();

// dl-1 (2/10), docs/i18n/VOICE.md §2 rows 7–12, el + tr + en. The «cut sheet: signed label» line is only drawn when every free planting was sprayed (no e2e fixture has that), so its words are pinned here.
const KEYS = ['today.who.none', 'ui.sheet.crop.today', 'ui.sheet.crop.today.none', 'ui.sheet.crates.none', 'ui.sheet.cut.free.why', 'ui.sheet.cut.unknown.why'] as const;
const WANT = {
  el: {
    'today.who.none': 'Σήμερα δεν έχει γραφτεί ούτε κοπή ούτε ψεκασμός.',
    'ui.sheet.crop.today': 'Σήμερα κόπηκαν',
    'ui.sheet.crop.today.none': 'άγνωστο: σήμερα δεν έχει γραφτεί κοπή',
    'ui.sheet.crates.none': 'Σε αυτές τις ημέρες δεν γράφτηκε καμία κοπή, άρα δεν ξέρουμε πόσες κλούβες κόπηκαν. Δεν είναι μηδέν.',
    'ui.sheet.cut.free.why': 'Σύμφωνα με την υπογεγραμμένη ετικέτα, η αναμονή έχει περάσει. Αν είναι ώριμες, δεν το ξέρουμε.',
    'ui.sheet.cut.unknown.why': "Δεν ξέρουμε πόση αναμονή έχει: λείπει υπογεγραμμένη ετικέτα. Γι' αυτό δεν το μετράμε ανάμεσα στα ελεύθερα.",
  },
  tr: {
    'today.who.none': 'Bugün henüz ne kesim ne ilaçlama yazıldı.',
    'ui.sheet.crop.today': 'Bugün kesilen kasa',
    'ui.sheet.crop.today.none': 'bilinmiyor: bugün hiç kesim yazılmamış',
    'ui.sheet.crates.none': 'Bu günlerde hiç kesim yazılmamış; kaç kasa kesildiğini bilmiyoruz. Bu, sıfır demek değil.',
    'ui.sheet.cut.free.why': 'İmzalı etikete göre bekleme süresi geçti. Olgun olup olmadığını bilmiyoruz.',
    'ui.sheet.cut.unknown.why': 'Bekleme süresini bilmiyoruz: imzalı etiket eksik. Bu yüzden «bekleme süresi olmayanlar» arasında saymıyoruz.',
  },
  en: {
    'today.who.none': 'Neither a cut nor a spraying has been written today.',
    'ui.sheet.crop.today': 'Crates cut today',
    'ui.sheet.crop.today.none': 'unknown: nothing cut has been written today',
    'ui.sheet.crates.none': 'No cut was written on these days, so we don’t know how many crates were cut. This is not zero.',
    'ui.sheet.cut.free.why': 'According to the signed label, the waiting period is over. We don’t know if they are ripe.',
    'ui.sheet.cut.unknown.why': 'We don’t know how long the wait is: a signed label is missing. That is why we don’t count it among those with no waiting period.',
  },
} as const;
const NOTE = { el: 'Αν είναι ώριμες, δεν το ξέρουμε.', tr: 'Olgun olup olmadığını bilmiyoruz.', en: 'We don’t know if they are ripe.' } as const;

describe.each(['el', 'tr', 'en'] as const)('Σήμερα sheets and the empty line (%s)', (lang) => {
  const d = dictionaries[lang] as Record<string, string>;
  it.each(KEYS)('%s says what VOICE.md says', (k) => expect(d[k]).toBe(WANT[lang][k]));
  it('escape attempt: «ripe» appears only inside «we do not know»; never «ready» or «must be cut»; «not written» is never 0', () => {
    for (const k of KEYS) {
      const v = d[k]!;
      expect(v, k).not.toMatch(/hazır|ready|έτοιμ|να κοπούν|must be cut|gerek|lazım/i);
      expect(v.replace(NOTE[lang], ''), k).not.toMatch(/ripe|olgun|ώριμ/i);
      expect(v, k).not.toMatch(/(^|\s)0\s*(κλούβ|kasa|crate)/i);
    }
  });
});
