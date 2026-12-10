import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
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

// dt-2b (council/3-details.md findings 19 and 33): no ALL-CAPS emphasis inside a sentence, and no abbreviated words on the screens.
// Greek capitals lose their accents, so emphasis is a bold weight or plain words, never capitals. Units keep their short form (CLAUDE.md «0,6 στρ.»).
// Every exception below is deliberate and named: a new capital word or abbreviation anywhere else turns the lint red.
const GREEK_CAPS = /(?<!\p{L})(?:(?=\p{Script=Greek})\p{Lu}){2,}(?!\p{L})/gu;
/** Acronyms and official names (letters of a name, not emphasis): VAT number, farm-subsidy code, cadastre code, VAT, EU. */
const ACRONYMS = new Set(['ΑΦΜ', 'ΟΣΔΕ', 'ΚΑΕΚ', 'ΦΠΑ', 'ΕΕ']);
/** Deliberate capital labels, per key: the demo badge (glossary: «ΕΠΙΔΕΙΞΗ», badges excepted), the status flags of a blocked label and of an unsigned register draft (safety wording, left as it is), the compass points. */
const CAPS_KEYS: Record<string, readonly string[]> = {
  'badge.demo': ['ΕΠΙΔΕΙΞΗ'], 'ui.share.demo': ['ΕΠΙΔΕΙΞΗ'], 'register.draft': ['ΠΡΟΣΧΕΔΙΟ'],
  'labeluse.status.blocked': ['ΑΠΟΚΛΕΙΣΜΕΝΟ'], 'spray.flag.label_none': ['ΑΠΟΚΛΕΙΣΜΕΝΟ'], 'spray.flag.label_blocked': ['ΑΠΟΚΛΕΙΣΜΕΝΟ'],
  'ui.install.warning': ['ΞΕΧΩΡΙΣΤΑ', 'ΠΡΙΝ'],   // data-loss warning, emphasised in tr and en too: stays until Bora decides
  'ui.weather.dir.ne': ['ΒΑ'], 'ui.weather.dir.se': ['ΝΑ'], 'ui.weather.dir.sw': ['ΝΔ'], 'ui.weather.dir.nw': ['ΒΔ'],
};
const capsWords = (k: string, v: string): string[] => (v.replace(/\u00AD/g, '').match(GREEK_CAPS) ?? []).filter((w) => !ACRONYMS.has(w) && !(CAPS_KEYS[k] ?? []).includes(w));

/** Abbreviated words, matched on the folded text (no accents, lower case). The day unit «ημ.», ordinals written with digits («1η», «2η»), «αρ.», «εβδ.», «κ.λπ.». */
const ABBREVIATIONS = [/(?<![α-ω])ημ\./u, /\d(?:η|ης|ο|ος|ον)(?![α-ω])/u, /(?<![α-ω])αρ\./u, /(?<![α-ω])εβδ\./u, /(?<![α-ω])κ\.λπ/u];
/** Kept on purpose, per key: the waiting ring is 56 px wide and its small unit «ημ.» is sized to fit it (dv-30b). */
const ABBR_KEYS: Record<string, readonly string[]> = { 'ui.ring.days.short.one': ['ημ.'], 'ui.ring.days.short.other': ['ημ.'], 'register.json': ['2η'] };   // register.json: «2η μορφή» awaits Bora's decision (is-11)
const abbreviations = (k: string, v: string): string[] => {
  const f = fold(v);
  return ABBREVIATIONS.flatMap((re) => { const m = re.exec(f); return m && !(ABBR_KEYS[k] ?? []).includes(m[0]) ? [m[0]] : []; });
};

const emphasisViolations = (dict: Dict): string[] => Object.entries(dict).flatMap(([k, v]) => [
  ...capsWords(k, v).map((w) => `${k}: capital word «${w}»`),
  ...abbreviations(k, v).map((w) => `${k}: abbreviation «${w}»`),
]);

describe('Greek text: no capital emphasis, no abbreviated words', () => {
  for (const f of files) it(`${f}: no capital words outside the named list, no abbreviations`, () => expect(emphasisViolations(load(f))).toEqual([]));
  it('the exception lists name keys that exist and still carry their capital word', () => {
    const all: Dict = Object.assign({}, ...files.map(load));
    for (const [k, words] of Object.entries(CAPS_KEYS)) for (const w of words) expect(all[k], k).toContain(w);
    for (const [k, words] of Object.entries(ABBR_KEYS)) for (const w of words) expect(all[k], k).toContain(w);
  });
  it('no stylesheet turns Greek text into capitals (Greek capitals drop their accents)', () => {
    const src = new URL('../../src/', import.meta.url).pathname;
    const css = (readdirSync(src, { recursive: true }) as string[]).filter((f) => f.endsWith('.css'));
    expect(css.length).toBeGreaterThan(0);
    expect(css.filter((f) => /text-transform\s*:\s*(uppercase|capitalize)/i.test(readFileSync(join(src, f), 'utf8')))).toEqual([]);
  });
});

describe('escape attempts: capitals and abbreviations', () => {
  it('a clean dictionary passes (acronyms, one-letter capitals, mixed case)', () => expect(emphasisViolations({ a: 'Κωδικός ΟΣΔΕ και ΑΦΜ', b: '{n} kg N/στρ. · 5 ημέρες', c: 'Ο Νίκος, ΕΕ' })).toEqual([]));
  for (const bad of ['ΔΕΝ', 'ΠΡΙΝ', 'ΝΕΑ', 'ΞΕΧΩΡΙΣΤΑ', 'ΠΡΟΣΟΧΗ', 'ΜΗΝ', 'ΆΛΛΟ', 'ΠΡΟΣΟΧΉ', 'ΠΑΡΑΓΓΕΛΊΑ'])
    it(`planted capital «${bad}»`, () => expect(emphasisViolations({ k: `Κάντε ${bad} κάτι` })).toEqual([`k: capital word «${bad}»`]));
  it('capitals next to punctuation, at the ends and after a soft hyphen are still found', () => {
    expect(emphasisViolations({ a: 'ΠΡΟΣΟΧΗ: κάτι', b: 'κάτι ΠΡΟΣΟΧΗ', c: '«ΠΡΟΣΟΧΗ»', d: 'ΠΡΟ­ΣΟΧΗ' })).toHaveLength(4);
  });
  it('a listed capital word is allowed only under its own key', () => {
    expect(emphasisViolations({ 'badge.demo': 'ΕΠΙΔΕΙΞΗ' })).toEqual([]);
    expect(emphasisViolations({ 'ui.other': 'ΕΠΙΔΕΙΞΗ' })).toEqual(['ui.other: capital word «ΕΠΙΔΕΙΞΗ»']);
    expect(emphasisViolations({ 'ui.other': 'προς ΝΑ' })).toEqual(['ui.other: capital word «ΝΑ»']);
    expect(emphasisViolations({ 'badge.demo': 'ΕΠΙΔΕΙΞΗ ΔΕΝ' })).toEqual(['badge.demo: capital word «ΔΕΝ»']);
  });
  for (const bad of ['Καθυστερεί 5 ημ.', 'ΗΜ.', '6 ημ. στην αποθήκη', 'Από σπορά σε 1η κοπή', 'Μηχανικό αρχείο (2η μορφή)', 'η 3ος', 'αρ. 5', 'ΑΡ. 5', 'τρεις εβδ.', 'κλούβες κ.λπ.'])
    it(`planted abbreviation «${bad}»`, () => expect(abbreviations('k', bad)).toHaveLength(1));
  it('«2η» is allowed only under register.json', () => {
    expect(emphasisViolations({ 'register.json': 'Μηχανικό αρχείο (2η μορφή)' })).toEqual([]);
    expect(emphasisViolations({ 'ui.other': 'Μηχανικό αρχείο (2η μορφή)' })).toEqual(['ui.other: abbreviation «2η»']);
  });
  it('the small ring unit is allowed only under its own key', () => {
    expect(emphasisViolations({ 'ui.ring.days.short.one': 'ημ.' })).toEqual([]);
    expect(emphasisViolations({ 'ui.other': 'ημ.' })).toEqual(['ui.other: abbreviation «ημ.»']);
  });
  it('whole words and unit forms are not flagged', () => expect(emphasisViolations({ a: '5 ημέρες', b: 'ημερομηνία', c: '0,6 στρ.', d: 'πρώτη κοπή', e: 'Τρίτη' })).toEqual([]));
});
