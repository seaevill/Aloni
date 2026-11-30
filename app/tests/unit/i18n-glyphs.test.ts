import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

// dv-5: no text glyph stands in for an icon inside a translated string (PLAN §3: no «✓ ✗ ＋ ▼ 🔒» in UI strings). The icon component draws them. dt-6 adds the lock to THIS list; no second test.
const GLYPHS = ['✓', '✗', '＋', '🔒'];   // ✓ ✗ ＋ and (dt-6) the colour-emoji lock
const DIR = new URL('../../src/i18n/', import.meta.url);

/** Every string value of a nested JSON, with its key path. */
function strings(node: unknown, path = ''): Array<[string, string]> {
  if (typeof node === 'string') return [[path, node]];
  if (node && typeof node === 'object') return Object.entries(node).flatMap(([k, v]) => strings(v, path ? `${path}.${k}` : k));
  return [];
}
const found = (json: unknown): string[] => strings(json).filter(([, v]) => GLYPHS.some((g) => v.includes(g))).map(([k]) => k);

describe('i18n strings carry no icon glyphs', () => {
  it('el, tr, en and hi: zero keys hold ✓ ✗ ＋ 🔒', () => {
    const files = readdirSync(DIR).filter((f) => f.endsWith('.json'));
    expect(files.length).toBeGreaterThanOrEqual(8);
    const bad = files.flatMap((f) => found(JSON.parse(readFileSync(new URL(f, DIR), 'utf8'))).map((k) => `${f}: ${k}`));
    expect(bad).toEqual([]);
  });
  it('escape attempt: the scan sees a glyph at the start, in the middle and nested', () => {
    expect(found({ a: '＋ Σημείωση', b: { c: 'Φορτώθηκε ✓ · αναίρεση' }, d: 'κουμπί «✗»', e: 'καθαρό', f: '🔒 Ρόκα άγνωστο' })).toEqual(['a', 'b.c', 'd', 'f']);
  });
});
