import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

// dv-12: the card is bordered and flat (16 px corners), a grouped list is a card with no padding, a row has slots, a pressed state and an inset divider. Άλλα is built from them.
const SRC = new URL('../../src/ui/', import.meta.url);
const read = (rel: string): string => readFileSync(new URL(rel, SRC), 'utf8');
const rule = (css: string, sel: string): string => new RegExp(`(^|\\n)${sel.replace(/[.[\]()+>]/g, '\\$&')}\\s*\\{([^}]*)\\}`).exec(css)?.[2] ?? '';

describe('card, grouped list and row', () => {
  const css = read('ds/ds.css');
  it('the card has a 1 px line border, 16 px corners and no shadow', () => {
    const card = rule(css, '.ds-card');
    expect(card).toMatch(/border:\s*var\(--bw-1\) solid var\(--line\)/);
    expect(card).toMatch(/border-radius:\s*var\(--r-3\)/);
    expect(card).not.toMatch(/box-shadow/);
  });
  it('the grouped list is a card with no padding', () => {
    const list = rule(css, '.ds-list');
    expect(list).toMatch(/border-radius:\s*var\(--r-3\)/);
    expect(list).toMatch(/padding:\s*0/);
    expect(list).not.toMatch(/box-shadow/);
  });
  it('a row has a pressed state, an inset divider and no divider under the last row', () => {
    expect(css).toMatch(/button\.ds-lrow:active\s*\{[^}]*background:\s*var\(--c-surface-2\)/);
    expect(css).toMatch(/\.ds-lrow \+ \.ds-lrow::before\s*\{[^}]*inset-inline-start:\s*var\(--row-inset\)/);
    expect(rule(css, '.ds-lrow')).not.toMatch(/border-bottom/);
  });
  it('Surfaces exports List and Row, and Άλλα uses them instead of the old card-shaped button rows', () => {
    const surfaces = read('ds/Surfaces.tsx');
    expect(surfaces).toMatch(/export function List\(/);
    expect(surfaces).toMatch(/export function Row\(/);
    expect(read('ds/index.ts')).toMatch(/\bList\b.*\bRow\b/);
    const more = read('More.tsx');
    expect(more).toMatch(/<List\b/);
    expect(more).toMatch(/<Row\b/);
    expect(more).not.toMatch(/class="row"/);
  });
});
