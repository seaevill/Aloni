import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

// dv-5 base elements: icon stroke 1.75 px, no <h4> under an <h2> (axe heading-order), a sheet's scrolling body can take focus from the keyboard.
const SRC = new URL('../../src/', import.meta.url);
const tsx = (dir = ''): string[] => readdirSync(new URL(dir, SRC), { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? tsx(`${dir}${e.name}/`) : e.name.endsWith('.tsx') ? [`${dir}${e.name}`] : []));
const read = (rel: string): string => readFileSync(new URL(rel, SRC), 'utf8');

describe('base elements', () => {
  it('the icon set draws at 1.75 px stroke (PLAN §3)', () => {
    expect(read('ui/icons/Icon.tsx')).toMatch(/stroke-width="1\.75"/);
  });
  it('no screen jumps from h2 to h4: there is no <h4> in the app', () => {
    expect(tsx().filter((f) => /<h4[\s>]/.test(read(f)))).toEqual([]);
  });
  it('the sheet body is a focusable scroll region', () => {
    expect(read('ui/ds/DetailSheet.tsx')).toMatch(/class="ds-sheet-body"[^>]*tabIndex=\{0\}/);
  });
  it('one base :focus-visible ring and inherited link and button colour live in styles.css', () => {
    const css = read('ui/styles.css');
    expect(css).toMatch(/(^|\n):focus-visible\s*\{[^}]*outline:\s*var\(--bw-2\) solid var\(--fg\)/);
    expect(css).toMatch(/(^|\n)a, button \{[^}]*color:\s*inherit/);
  });
});
