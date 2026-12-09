import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { OWNER_SHEETS, WORKER_SHEETS } from '../../src/ui/sheets';

// dv-23 (1/2): every registered detail sheet opens in ONE shell (DetailSheet: handle, focusable body, overscroll contained) and a sheet's Save button sits in the shell's sticky action bar (SheetActions).
const SRC = fileURLToPath(new URL('../../src/ui/', import.meta.url));
const read = (f: string): string => readFileSync(join(SRC, f), 'utf8');
const all = (readdirSync(SRC, { recursive: true }) as string[]).filter((f) => /\.tsx$/.test(f));

/** kind -> the file whose component the registry points at (a lazy import names its own file, else the registering file). */
function registered(): Map<string, string> {
  const out = new Map<string, string>();
  for (const f of all) {
    for (const m of read(f).matchAll(/registerSheet\(\s*'([a-z]+)'\s*,([^\n]*)/g)) {
      const lazy = /import\('\.\/([A-Za-z]+)'\)/.exec(m[2] as string);
      out.set(m[1] as string, lazy ? `${lazy[1]}.tsx` : f);
    }
  }
  return out;
}

describe('every registered sheet uses the one shell', () => {
  const kinds = registered();
  it('finds every classified kind (the real count is the size of the two audience lists)', () => {
    expect([...kinds.keys()].sort()).toEqual([...OWNER_SHEETS, ...WORKER_SHEETS].sort());
  });
  it.each([...kinds])('%s: its component is drawn by DetailSheet', (_kind, file) => {
    expect(read(file), file).toMatch(/\bDetailSheet\b/);
    expect(read(file), `${file} must not draw its own sheet layer`).not.toContain('ds-sheet-layer');
  });
  it('the shell has the grab handle, a focusable body, and a body that keeps the scroll to itself', () => {
    const shell = read('ds/DetailSheet.tsx');
    expect(shell).toContain('data-testid="sheet-handle"');
    expect(shell).toMatch(/class="ds-sheet-body" tabIndex=\{0\}/);
    expect(readFileSync(join(SRC, 'ds/ds.css'), 'utf8')).toMatch(/\.ds-sheet-body \{[^}]*overscroll-behavior:contain/);
  });
});

describe('the sticky action bar', () => {
  const css = readFileSync(join(SRC, 'ds/ds.css'), 'utf8');
  it('SheetActions is part of the shell and the design system barrel', () => {
    expect(read('ds/DetailSheet.tsx')).toMatch(/export function SheetActions/);
    expect(readFileSync(join(SRC, 'ds/index.ts'), 'utf8')).toMatch(/SheetActions/);
  });
  it('inside a sheet the bar sticks to the bottom of the body; outside a sheet it draws nothing of its own', () => {
    expect(css).toMatch(/\.ds-sheet-actions \{ display:contents; \}/);
    expect(css).toMatch(/\.ds-sheet-body \.ds-sheet-actions \{[^}]*position:sticky;[^}]*bottom:calc\(-1 \* var\(--sp-24\)\)/);
  });
  it('the body leaves room under a focused field for the bar', () => expect(css).toMatch(/\.ds-sheet-body \{[^}]*--sheet-bar-h:[^}]*scroll-padding-bottom:calc\(var\(--sheet-bar-h\)/));
  it('every Save of a form that a sheet can hold is inside <SheetActions> (escape attempt: a bare -save button)', () => {
    const own = new Set(['WorkerApp.tsx', 'ParcelMap.tsx', 'CustomerOrderLines.tsx', 'RegisterFillByCause.tsx', 'RegisterFillIn.tsx']);   // the worker's own screen, a full-screen map, and inline edits that are not a form's main button
    const bare: string[] = [];
    for (const f of all) {
      if (own.has(f.split('/').pop() as string)) continue;
      for (const line of read(f).split('\n')) if (/data-testid="[a-z0-9-]*-save"/.test(line) && !/<SheetActions>.*<\/SheetActions>/.test(line)) bare.push(`${f}: ${line.trim().slice(0, 90)}`);
    }
    expect(bare).toEqual([]);
  });
});
