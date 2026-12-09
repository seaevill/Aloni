import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

// dv-28: a custom property of tokens.css that nothing reads is dead weight (it goes stale and hides which names are alive). Every OLD-named token must be read by a var(), by another token, or named in a script;
// the PLAN names (--c-*, --t-*, --s-*, --r-*, --d-*) are the design system itself and are pinned by tokens-v2.test.ts instead.
const SRC = new URL('../../src/', import.meta.url);
const walk = (dir: string): string[] => readdirSync(new URL(dir, SRC), { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(`${dir}${e.name}/`) : [`${dir}${e.name}`]));
const strip = (t: string) => t.replace(/\/\*[\s\S]*?\*\//g, '');
const PLAN = /^--(c|t|s|r|d)-/;
const PINNED = new Set(['--leaf']);   // read by name in contrast.test.ts (the free marker's 3:1 on a card), not by a stylesheet: it stays while that test needs it

/** Old-named tokens declared in `tokens` and read nowhere in `others` (their var() reads and script mentions) or in `tokens` itself. */
const unused = (tokens: string, others: string): string[] => {
  const declared = [...new Set([...strip(tokens).matchAll(/(--[\w-]+)\s*:/g)].map((m) => m[1]!))].filter((n) => !PLAN.test(n) && !PINNED.has(n));
  const reads = new Set([...strip(`${tokens}\n${others}`).matchAll(/var\(\s*(--[\w-]+)/g)].map((m) => m[1]!));
  const named = new Set([...others.matchAll(/(--[\w-]+)/g)].map((m) => m[1]!));
  return declared.filter((n) => !reads.has(n) && !named.has(n));
};

describe('no old custom property is declared but never read', () => {
  it('tokens.css holds no dead old-named token', () => {
    const files = walk('').filter((f) => /\.(css|tsx?)$/.test(f) && f !== 'ui/tokens.css');
    expect(files.length).toBeGreaterThan(100);   // a walk that finds nothing would pass for the wrong reason
    const others = [...files.map((f) => readFileSync(new URL(f, SRC), 'utf8')), readFileSync(new URL('../../index.html', import.meta.url), 'utf8')].join('\n');
    expect(unused(readFileSync(new URL('ui/tokens.css', SRC), 'utf8'), others)).toEqual([]);
  });
  it('escape attempt: a dead old name is caught, a read one, a PLAN one and one named in a script are not', () => {
    expect(unused(':root { --old-dead: 1px; --old-read: 2px; --c-plan: red; --old-js: 3px; --old-chain: 4px; --user: var(--old-chain); }', '.x { margin: var(--old-read); } const n = "--old-js"; .y { gap: var(--user); }')).toEqual(['--old-dead']);
  });
});
