import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import hi from '../../src/i18n/hi.json';
import el from '../../src/i18n/el.json';
import tr from '../../src/i18n/tr.json';

// hata-127: docs/i18n/hi-review.md is the ONE table Bora hands to a Hindi-speaking worker. It must carry every hi.json key
// (it had 80 rows for 155 keys) with the same texts as the app, so a new Hindi key cannot be added without regenerating it:
//   node scripts/hi-print.mjs
const cell = (s: string) => s.replace(/\|/g, '\\|').replace(/\n/g, ' ');
const rows = new Map<string, string[]>();
for (const line of readFileSync('../docs/i18n/hi-review.md', 'utf8').split('\n')) {
  const m = /^\| ([A-Za-z][\w.]*) \| (.*) \|(?: (.*))? \|$/.exec(line);
  if (!m || m[1] === 'Anahtar') continue;
  rows.set(m[1], line.slice(2, -1).split(' | ').map((c) => c.trim()));
}

describe('docs/i18n/hi-review.md matches app/src/i18n/hi.json', () => {
  const keys = Object.keys(hi) as (keyof typeof hi)[];
  it('has exactly one row for every hi.json key, and no row for a key hi.json no longer has', () => {
    expect([...rows.keys()].sort()).toEqual([...keys].sort());
  });
  it('each row shows the app\'s own Hindi, Greek and Turkish text, with the last column empty', () => {
    const wrong = keys.filter((k) => {
      const r = rows.get(k);
      return !r || r[1] !== cell(hi[k]) || r[2] !== cell((el as Record<string, string>)[k]) || r[3] !== cell((tr as Record<string, string>)[k]) || (r[4] ?? '') !== '';
    });
    expect(wrong).toEqual([]);
  });
});
