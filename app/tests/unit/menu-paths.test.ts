import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

// hata-161: a hint like «(Άλλα → Αρχείο ψεκασμών)» tells the owner where to tap. Every step must be the EXACT text of a real
// menu row / screen heading in the same language, or the owner follows the arrow and finds no such screen.
const DIR = new URL('../../src/i18n/', import.meta.url);
const LANGS = ['el', 'tr', 'en'] as const;
const read = (f: string): Record<string, string> => { try { return JSON.parse(readFileSync(new URL(f, DIR), 'utf8')); } catch { return {}; } };
const dict = (l: string) => ({ ...read(`${l}.json`), ...read(`ui.${l}.json`), ...read(`cx.${l}.json`), ...read(`tb.${l}.json`) });
/** The keys whose text is a real menu row or a screen heading a hint may name (More.tsx rows and the screens they open). */
const SCREEN_KEYS = ['more.settings', 'register.open', 'backup.title', 'workers.open', 'more.info', 'ui.money.open', 'photos.title', 'tab.stock'];

/** Every «Root → step → step» path in a text. Returns the steps that are NOT an exact screen name (longest-prefix match, so a name may itself contain brackets). */
export function badSteps(text: string, root: string, names: string[]): string[] {
  const bad: string[] = [];
  const sorted = [...names].sort((a, b) => b.length - a.length);
  let from = 0;
  for (;;) {
    const at = text.indexOf(`${root} → `, from);
    if (at < 0) break;
    let rest = text.slice(at + root.length);
    from = at + root.length;
    while (rest.startsWith(' → ')) {
      rest = rest.slice(3);
      const hit = sorted.find((n) => rest.startsWith(n));
      if (!hit) { bad.push(rest.split(/[).]/)[0]); break; }
      rest = rest.slice(hit.length);
    }
  }
  return bad;
}

describe('hata-161: every «→» step in a hint is a real screen name', () => {
  for (const l of LANGS) {
    const d = dict(l);
    const names = SCREEN_KEYS.map((k) => d[k]);
    const roots = [d['more.title'], 'Άλλα'].filter((r, i, a) => a.indexOf(r) === i);
    it(`${l}: all paths start at «${d['more.title']}» and name only real screens`, () => {
      const problems: string[] = [];
      for (const [k, v] of Object.entries(d)) {
        if (!v.includes(' → ')) continue;
        for (const root of roots) {
          for (const s of badSteps(v, root, names)) problems.push(`${l}:${k} → «${s}»`);
        }
        if (l !== 'el' && v.includes('Άλλα → ') && d['more.title'] !== 'Άλλα') problems.push(`${l}:${k} starts at the Greek «Άλλα»`);
      }
      expect(problems).toEqual([]);
    });
  }

  it('the three texts from the council note (item 10) name the real path', () => {
    const el = dict('el');
    expect(el['ready.vat']).toContain(`${el['more.title']} → ${el['register.open']}`);
    expect(el['golive.backup']).toContain(`${el['more.title']} → ${el['more.settings']} → ${el['backup.title']}`);
    expect(el['ui.install.warning']).toContain(`${el['more.title']} → ${el['more.settings']} → ${el['backup.title']}`);
  });

  it('escape attempts: an invented name, a skipped step and a near-miss are all caught', () => {
    const names = ['Ρυθμίσεις και σύνδεση', 'Αντίγραφο δεδομένων'];
    expect(badSteps('(Άλλα → Μητρώο ψεκασμών)', 'Άλλα', names)).toEqual(['Μητρώο ψεκασμών']);
    expect(badSteps('(Άλλα → αντίγραφο)', 'Άλλα', names)).toEqual(['αντίγραφο']);
    expect(badSteps('(Άλλα → Ρυθμίσεις και σύνδεση → Αντίγραφο)', 'Άλλα', names)).toEqual(['Αντίγραφο']);
    expect(badSteps('(Άλλα → Ρυθμίσεις και σύνδεση → Αντίγραφο δεδομένων)', 'Άλλα', names)).toEqual([]);
  });
});
