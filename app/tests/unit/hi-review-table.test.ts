import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import hi from '../../src/i18n/hi.json';
import el from '../../src/i18n/el.json';
import tr from '../../src/i18n/tr.json';

// hata-127: docs/i18n/hi-review.md is the ONE table Bora hands to a Hindi-speaking worker. It must carry every hi.json key
// (it had 80 rows for 155 keys) with the same texts as the app, so a new Hindi key cannot be added without regenerating it:
//   node scripts/hi-print.mjs
// The last column («Doğru mu?») is for the worker's ✓ or correction: the test never looks at its content.
const cell = (s: string) => s.replace(/\|/g, '\\|').replace(/\n/g, ' ');
// Every line of the table block (lines starting with «|») must be a header, the separator or a 5-cell row; anything else is reported, never skipped.
export function parseTable(md: string): { rows: Map<string, string[]>; bad: string[]; head: number } {
  const rows = new Map<string, string[]>();
  const bad: string[] = [];
  let head = 0;
  for (const line of md.split('\n').filter((l) => l.startsWith('|'))) {
    if (/^\|[-| ]+\|$/.test(line)) { head++; continue; }
    const cells = line.replace(/^\| /, '').replace(/\|$/, '').split(' | ').map((c) => c.trim());
    if (cells[0] === 'Anahtar') { head++; continue; }
    if (cells.length !== 5 || !/^[A-Za-z][\w.]*$/.test(cells[0]) || rows.has(cells[0])) bad.push(line);
    else rows.set(cells[0], cells);
  }
  return { rows, bad, head };
}
const { rows, bad, head } = parseTable(readFileSync('../docs/i18n/hi-review.md', 'utf8'));

describe('docs/i18n/hi-review.md matches app/src/i18n/hi.json', () => {
  const keys = Object.keys(hi) as (keyof typeof hi)[];
  it('every table line is the header, the separator or a 5-cell row of its own key (an unescaped «|» cannot hide a row)', () => {
    expect(bad).toEqual([]);
    expect(head).toBe(2);
  });
  it('has exactly one row for every hi.json key, and no row for a key hi.json no longer has', () => {
    expect([...rows.keys()].sort()).toEqual([...keys].sort());
  });
  it('each row shows the app\'s own Hindi, Greek and Turkish text (the last column is the reviewer\'s and is not compared)', () => {
    const wrong = keys.filter((k) => {
      const r = rows.get(k);
      return !r || r[1] !== cell(hi[k]) || r[2] !== cell((el as Record<string, string>)[k]) || r[3] !== cell((tr as Record<string, string>)[k]);
    });
    expect(wrong).toEqual([]);
  });
  it('a table the worker has filled in (✓, a free-text correction) still parses with no bad line', () => {
    const md = readFileSync('../docs/i18n/hi-review.md', 'utf8')
      .replace(/^(\| badge\.demo \| .*) \| \|$/m, '$1 | ✓ |')
      .replace(/^(\| demo\.banner \| .*) \| \|$/m, '$1 | सही: "डेमो – काल्पनिक आँकड़े" (शब्द बदलें) |');
    expect(md).toContain('| ✓ |');
    expect(md).toContain('सही:');
    const t = parseTable(md);
    expect(t.bad).toEqual([]);
    expect(t.rows.size).toBe(keys.length);
    expect(t.rows.get('badge.demo')?.[4]).toBe('✓');
  });
  it('a row with an unescaped «|» inside a cell is reported as a bad line', () => {
    expect(parseTable('| Anahtar | a | b | c | d |\n|---|---|---|---|---|\n| x.y | one | two | th | ree | |\n').bad).toHaveLength(1);
  });
});
