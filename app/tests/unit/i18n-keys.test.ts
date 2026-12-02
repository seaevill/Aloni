import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { dictionaries, ensureAllLangs } from '../../src/i18n';
await ensureAllLangs();      // tr, en and hi are loaded on demand in the app; the checks compare all of them
import tbEl from '../../src/i18n/tb.el.json';   // the Σήμερα preview B texts live in their own files (loaded with that chunk), and are held to the same checks
import tbTr from '../../src/i18n/tb.tr.json';
import tbEn from '../../src/i18n/tb.en.json';
import { findBracketedNotes, findI18nProblems, type Dicts } from './helpers/i18n-check';

const SRC = new URL('../../src/', import.meta.url).pathname;
const source = (readdirSync(SRC, { recursive: true }) as string[])
  .filter((f) => /\.(ts|tsx)$/.test(f) && !f.endsWith('.d.ts'))
  .map((f) => readFileSync(join(SRC, f), 'utf8'))
  .join('\n');
const real: Dicts = { el: { ...dictionaries.el, ...tbEl }, tr: { ...dictionaries.tr, ...tbTr }, en: { ...dictionaries.en, ...tbEn } };

describe('i18n keys (real files)', () => {
  const p = findI18nProblems(real, source);
  it('every t("literal") key exists in el, tr and en', () => expect(p.missingInDict).toEqual([]));
  it('no dead keys: every key is spelled out as a quoted literal in src (no dynamic keys)', () => expect(p.deadKeys).toEqual([]));
  it('tr and en have exactly the same keys as el', () => expect(p.keySetMismatch).toEqual([]));
  it('{placeholders} match across languages', () => expect(p.placeholderMismatch).toEqual([]));
});

describe('i18n checks go red on bad input (negative tests)', () => {
  const dicts: Dicts = { el: { a: 'α {n}', b: 'β' }, tr: { a: 'a {n}', b: 'b' }, en: { a: 'a {n}', b: 'b' } };
  const code = "t('a'); t('b');";
  it('baseline is clean', () => expect(findI18nProblems(dicts, code)).toEqual({ missingInDict: [], deadKeys: [], keySetMismatch: [], placeholderMismatch: [] }));
  it('a key used in code but missing from a language', () => {
    expect(findI18nProblems(dicts, `${code} t('zzz');`).missingInDict).toEqual(['el:zzz', 'tr:zzz', 'en:zzz']);
    const missingTr: Dicts = { ...dicts, tr: { a: 'a {n}' } };
    expect(findI18nProblems(missingTr, code).keySetMismatch).toEqual(['tr:b']);
  });
  it('a dead (unused) key', () => {
    const withDead: Dicts = { el: { ...dicts.el, dead: 'x' }, tr: { ...dicts.tr, dead: 'x' }, en: { ...dicts.en, dead: 'x' } };
    expect(findI18nProblems(withDead, code).deadKeys).toEqual(['dead']);
  });
  it('plural forms count as used through their base key, and are dead without it', () => {
    const plural: Dicts = { el: { 'n.one': '1', 'n.other': '{n}' }, tr: { 'n.one': '1', 'n.other': '{n}' }, en: { 'n.one': '1', 'n.other': '{n}' } };
    expect(findI18nProblems(plural, "tn('n', 2)").deadKeys).toEqual([]);
    expect(findI18nProblems(plural, 'nothing').deadKeys).toEqual(['n.one', 'n.other']);
  });
  it('a key that only tr or en has', () => {
    const extra: Dicts = { ...dicts, en: { ...dicts.en, only_en: 'x' } };
    expect(findI18nProblems(extra, code).keySetMismatch).toEqual(['el:only_en', 'tr:only_en']);
  });
  it('a placeholder that differs', () => {
    const bad: Dicts = { ...dicts, tr: { a: 'a {m}', b: 'b' } };
    expect(findI18nProblems(bad, code).placeholderMismatch).toEqual(['tr:a']);
  });
});

describe('no drafting notes reach the reader (hata-15)', () => {
  it.each(['el', 'tr', 'en', 'hi'] as const)('%s: no bracketed note in any user-facing text', (l) => expect(findBracketedNotes(dictionaries[l], l)).toEqual([]));
  it('escape attempt: a bracketed note on any key goes red, also on an allowed key with different text', () => {
    expect(findBracketedNotes({ a: 'x [x] y' }, 'el')).toEqual(['el:a: [x]']);
    expect(findBracketedNotes({ 'info.controller.unset': '[not set] [note]' }, 'en')).toEqual(['en:info.controller.unset: [note]']);
    expect(findBracketedNotes({ 'register.holder.none': '[not set]' }, 'en')).toEqual([]);
    expect(findBracketedNotes({ a: 'Hello {name}' }, 'en')).toEqual([]);
  });
});
