import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

// dt-2a (details review, council/3-details.md, A. Greek text): the Greek screens speak to the user with the polite plural («εσείς»), never «εσύ».
// And one thing, one word: a planting is «φύτευση», never «φυτεία» (glossary: planting / lot → φύτευση).
// Reads EVERY Greek dictionary on disk (el, ui, cx, tb), not only the merged one, so a new file cannot slip past.
const DIR = new URL('../../src/i18n/', import.meta.url);
const fold = (s: string) => s.replace(/­/g, '').normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

/** Informal (singular «εσύ») forms, folded (no accents, lower case). A word counts only as a whole word. Past-tense look-alikes («έγραψε», «άλλαξε», «ψέκασε», «άνοιξε») are NOT in the list: they are not commands. */
const INFORMAL = [
  'σου', 'εσυ', 'εσενα',
  'φορτωσε', 'επιλεξε', 'διαλεξε', 'γραψε', 'πατησε', 'πατα', 'περπατησε', 'δοκιμασε', 'ξαναδοκιμασε', 'βαλε', 'δες', 'πες',
  'περιμενε', 'ελεγξε', 'προσθεσε', 'αποθηκευσε', 'διαγραψε', 'ξεκινα', 'κλεισε', 'διαβασε', 'αντιγραψε', 'καταχωρισε', 'συμπληρωσε', 'ενημερωσε',
  'γραφεις', 'εχεις', 'μπορεις', 'θελεις', 'ξερεις', 'βλεπεις', 'εισαι', 'χρειαζεσαι', 'αποφασιζεις',
];
const informalRe = new RegExp(`(?<![α-ω])(${INFORMAL.join('|')})(?![α-ω])`, 'u');
const plantingRe = /φυτει/u;   // the same root the glossary «banned» block carries (φυτεία, φυτείες, φυτείας, φυτειών)

type Dict = Record<string, string>;
const violations = (dict: Dict): string[] => Object.entries(dict).flatMap(([k, v]) => {
  const f = fold(v);
  return [informalRe.test(f) && `${k}: informal «εσύ» form`, plantingRe.test(f) && `${k}: «φυτεία» (use «φύτευση»)`].filter((x): x is string => !!x);
});

const files = readdirSync(DIR).filter((f) => /(^|\.)el\.json$/.test(f));
const load = (f: string): Dict => JSON.parse(readFileSync(new URL(f, DIR), 'utf8'));

describe('Greek register: «εσείς», «φύτευση»', () => {
  it('the scan reads el, ui, cx and tb', () => expect(files.sort()).toEqual(['cx.el.json', 'el.json', 'tb.el.json', 'ui.el.json']));
  for (const f of files) it(`${f}: no «εσύ» forms, no «φυτεία»`, () => expect(violations(load(f))).toEqual([]));
  it('the glossary «banned» block carries the φυτει root', () => {
    const doc = readFileSync(new URL('../../../docs/i18n/glossary-el.md', import.meta.url), 'utf8');
    expect(/^φυτει \| \*/m.test(/```banned\n([\s\S]*?)```/.exec(doc)?.[1] ?? '')).toBe(true);
  });
});

describe('escape attempts: the lint goes red on a planted violation', () => {
  it('a clean dictionary passes', () => expect(violations({ a: 'Πατήστε «Αποθήκευση».', b: 'Έγραψε ο εργάτης· άλλαξε η ετικέτα', c: 'Φύτευση: 12' })).toEqual([]));
  for (const bad of ['Φυτεία', 'δύο φυτείες', 'της φυτείας', 'φυτειών', 'ΦΥΤΕΙΑ']) it(`planted «${bad}»`, () => expect(violations({ k: `Νέα ${bad} εδώ` })).toEqual([`k: «φυτεία» (use «φύτευση»)`]));
  for (const bad of ['Πάτησε εδώ', 'Φόρτωσε το αρχείο', 'τα δεδομένα σου', 'εσύ αποφασίζεις', 'Μην γράφεις ονόματα', 'Γράψε ποσό', 'Δες τον χάρτη', 'ΠΑΤΗΣΕ'])
    it(`planted «${bad}»`, () => expect(violations({ k: bad })).toEqual([`k: informal «εσύ» form`]));
  it('a form hidden at the start, end, after a soft hyphen or next to punctuation is still found', () => {
    expect(violations({ a: 'Πά­τησε', b: '«Διάλεξε»;', c: 'Ρώτα τον γεωπόνο σου.' })).toHaveLength(3);
  });
  it('every informal form in the list is itself caught', () => { for (const w of INFORMAL) expect(informalRe.test(`λέξη ${w}.`), w).toBe(true); });
});
