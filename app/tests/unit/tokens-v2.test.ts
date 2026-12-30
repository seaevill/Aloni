import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

// dv-3: design system v2 tokens (docs/design/v2/PLAN.md §3), added NEXT TO the old names. Old names whose role is the same read the new value (one source);
// the dark values exist but only behind html[data-theme="dark"], which nothing sets until dt-11 is answered.
const read = (rel: string) => readFileSync(new URL(`../../src/${rel}`, import.meta.url), 'utf8');
const strip = (t: string) => t.replace(/\/\*[\s\S]*?\*\//g, '');
const walk = (dir: string): string[] => readdirSync(new URL(`../../src/${dir}`, import.meta.url), { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(`${dir}/${e.name}`) : [`${dir}/${e.name}`]));
const tokens = strip(read('ui/tokens.css'));
const decls = (block: string): Map<string, string> => new Map([...block.matchAll(/(--[\w-]+)\s*:\s*([^;]+);?/g)].map((m) => [m[1]!, m[2]!.trim()] as const));
const ROOT = decls(/:root\s*\{([^{}]*)\}/.exec(tokens)![1]!);
const DARK = decls(/html\[data-theme="dark"\]\s*\{([^{}]*)\}/.exec(tokens)?.[1] ?? '');
const norm = (v: string) => (/^#[0-9a-f]{3}$/.test(v) ? `#${[...v.slice(1)].map((c) => c + c).join('')}` : v);
/** Follow var(--x) chains to a literal (dark first, then :root). */
const val = (name: string, map = ROOT, depth = 0): string => {
  const raw = map.get(name) ?? ROOT.get(name);
  if (raw === undefined || depth > 6) return `UNDEFINED(${name})`;
  const m = /^var\(\s*(--[\w-]+)\s*\)$/.exec(raw);
  return m ? val(m[1]!, map, depth + 1) : norm(raw.toLowerCase());
};
const lum = (hex: string) => { const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)); return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!; };
const ratio = (a: string, b: string) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x! + 0.05) / (y! + 0.05); };

const LIGHT: Record<string, string> = { 'c-bg': '#f4f3ee', 'c-surface': '#ffffff', 'c-surface-2': '#ecebe4', 'c-ink': '#14201a', 'c-ink-2': '#3a463f', 'c-line': '#dedcd2', 'c-line-strong': '#7d8379', 'c-brand': '#1e5236', 'c-brand-tint': '#e3efde', 'c-accent': '#d5f36b',
  'c-free-bg': '#e4f2cc', 'c-free-fg': '#173f22', 'c-hold-bg': '#fbe4dc', 'c-hold-fg': '#6e1708', 'c-blocked-bg': '#7a1a0c', 'c-blocked-fg': '#ffffff', 'c-warn-bg': '#ffedc2', 'c-warn-fg': '#432c00',
  'c-frost-bg': '#e1ecfa', 'c-frost-fg': '#0a2c52', 'c-unknown-bg': '#ffffff', 'c-unknown-fg': '#2d3a32', 'c-neutral-bg': '#eeede6', 'c-neutral-fg': '#2d3a32' };

describe('v2 light tokens exist with the PLAN §3 values', () => {
  for (const [n, v] of Object.entries(LIGHT)) it(`--${n} = ${v}`, () => expect(val(`--${n}`)).toBe(v));
  it('spacing 4 8 12 16 20 24 32 40, radii 8 12 16 24, motion 120 200 280 ms', () => {
    expect(['s-1', 's-2', 's-3', 's-4', 's-5', 's-6', 's-8', 's-10'].map((n) => val(`--${n}`))).toEqual(['4px', '8px', '12px', '16px', '20px', '24px', '32px', '40px']);
    expect(['r-1', 'r-2', 'r-3', 'r-4'].map((n) => val(`--${n}`))).toEqual(['8px', '12px', '16px', '24px']);
    expect(['d-1', 'd-2', 'd-3'].map((n) => val(`--${n}`))).toEqual(['120ms', '200ms', '280ms']);
  });
  it('type scale in rem: display 34/40, title 28/34, h2 20/26, row 17/22, body 16/22, meta 14/20', () => {
    const t = (n: string) => `${val(`--t-${n}`)}/${val(`--t-${n}-lh`)}`;
    expect(['display', 'title', 'h2', 'row', 'body', 'meta'].map(t)).toEqual(['2.125rem/2.5rem', '1.75rem/2.125rem', '1.25rem/1.625rem', '1.0625rem/1.375rem', '1rem/1.375rem', '.875rem/1.25rem']);
  });
});

describe('contrast of the new pairs (>= 7:1 text, >= 3:1 line)', () => {
  for (const s of ['free', 'hold', 'blocked', 'warn', 'frost', 'unknown', 'neutral']) it(`status ${s}`, () => expect(ratio(val(`--c-${s}-fg`), val(`--c-${s}-bg`))).toBeGreaterThanOrEqual(7));
  it('ink and ink-2 on bg, surface and surface-2; white on brand; ink on accent; brand on tint; strong line >= 3:1', () => {
    for (const bg of ['--c-bg', '--c-surface', '--c-surface-2']) { expect(ratio(val('--c-ink'), val(bg))).toBeGreaterThanOrEqual(7); expect(ratio(val('--c-ink-2'), val(bg))).toBeGreaterThanOrEqual(7); }
    expect(ratio('#ffffff', val('--c-brand'))).toBeGreaterThanOrEqual(7);
    expect(ratio(val('--c-ink'), val('--c-accent'))).toBeGreaterThanOrEqual(7);
    expect(ratio(val('--c-brand'), val('--c-brand-tint'))).toBeGreaterThanOrEqual(7);
    expect(ratio(val('--c-line-strong'), val('--c-surface'))).toBeGreaterThanOrEqual(3);
    expect(ratio(val('--c-line-strong'), val('--c-bg'))).toBeGreaterThanOrEqual(3);
  });
});

/** dv-28: old names that are gone. Each was a plain alias of a v2 token, so every reader now names the v2 token itself. */
const RETIRED = ['warn', 'danger', 'hold-bg', 'hold-fg', 'blocked-bg', 'blocked-fg', 'frost-bg', 'frost-fg', 'amber-bg', 'amber-fg', 'unknown-fg', 'unknown-border'];
/** Retired names that `text` still declares (`--x:`) or reads (`var(--x`, also with spaces or a fallback). */
const revived = (text: string): string[] => RETIRED.filter((n) => new RegExp(`(?<![\\w-])--${n}\\s*:|var\\(\\s*--${n}(?![\\w-])`).test(strip(text)));

describe('dv-28: the retired status colour names stay retired', () => {
  it('no stylesheet, component, index.html or e2e spec declares or reads one', () => {
    const e2e = new URL('../e2e/', import.meta.url);
    const files = [
      ...walk('.').filter((f) => /\.(css|tsx?)$/.test(f)).map((f) => [f, read(f)] as const),
      ...readdirSync(e2e).filter((f) => f.endsWith('.ts')).map((f) => [`e2e/${f}`, readFileSync(new URL(f, e2e), 'utf8')] as const),
      ['index.html', readFileSync(new URL('../../index.html', import.meta.url), 'utf8')] as const,
    ];
    expect(files.length).toBeGreaterThan(200);   // a walk that finds nothing would pass for the wrong reason
    expect(files.flatMap(([f, t]) => revived(t).map((n) => `${f}: --${n}`))).toEqual([]);
  });
  it('escape attempt: a declaration, a plain read, a spaced read and a fallback read are all caught; v2 names and longer names are not', () => {
    expect(revived(':root{--warn :red}')).toEqual(['warn']);
    expect(revived('.a{color:var(--danger)}.b{color:var( --hold-fg)}.c{color:var(--x, var(--frost-bg, red))}')).toEqual(['danger', 'hold-fg', 'frost-bg']);
    expect(revived('.a{color:var(--c-hold-fg);background:var(--c-warn-bg)}.b{--c-unknown-fg:red;color:var(--warn-x)}')).toEqual([]);
  });
});

describe('same role = same source (old names read the new value)', () => {
  const MAP: Record<string, string> = { bg: 'c-bg', card: 'c-surface', fg: 'c-ink', muted: 'c-ink-2', tab: 'c-ink-2', line: 'c-line', field: 'c-line-strong', lime: 'c-accent',
    'sp-4': 's-1', 'sp-8': 's-2', 'sp-12': 's-3', 'sp-16': 's-4', 'sp-24': 's-6', 'r-sm': 'r-1', 'r-md': 'r-2', 'r-sheet': 'r-4', 'dur-1': 'd-1', 'dur-2': 'd-2', 'dur-3': 'd-3' };
  for (const [old, nu] of Object.entries(MAP)) it(`--${old} reads --${nu}`, () => expect(ROOT.get(`--${old}`)).toBe(`var(--${nu})`));
  it('values that must not move stay literal (their screens and e2e tests pin the old colour; they move in their own slice): green (hero, illustration stroke), lime-soft (illustration fill), the share-card brand colours, the card radius', () => {
    expect(val('--green')).toBe('#0b3525'); expect(val('--forest-2')).toBe('#0b3525'); expect(val('--lime-soft')).toBe('#eaf8c4'); expect(val('--lime-soft-fg')).toBe('#134a2b'); expect(val('--brand-forest')).toBe('#134a2b'); expect(val('--r-card')).toBe('22px');
  });
});

/** Colour literals in a block, normalised: two names with the same literal are a twin that goes stale when only one is edited. */
const twins = (block: Map<string, string>): string[] => {
  const by = new Map<string, string[]>();
  for (const [n, v] of block) if (/^#[0-9a-f]{3,8}$/i.test(v)) { const k = norm(v.toLowerCase()); by.set(k, [...(by.get(k) ?? []), n]); }
  return [...by].filter(([, ns]) => ns.length > 1).map(([v, ns]) => `${v}: ${ns.join(', ')}`);
};
describe('no colour value is written twice in :root', () => {
  it('every colour literal belongs to exactly one name (the brand-* picture colours are the documented exception)', () => {
    expect(ROOT.size).toBeGreaterThan(100);
    expect(twins(new Map([...ROOT].filter(([n]) => !n.startsWith('--brand-'))))).toEqual([]);
  });
  it('escape attempt: the check goes red on a twin, also with a different spelling', () => {
    expect(twins(decls(':root{--a:#FFF;--b:#ffffff;--c:#123456}'))).toEqual(['#ffffff: --a, --b']);
  });
});

describe('dark values exist but are OFF (dt-11)', () => {
  it('PLAN dark values are defined under html[data-theme="dark"]', () => {
    const names = ['c-bg', 'c-surface', 'c-ink', 'c-ink-2', 'c-line', 'c-accent', 'c-hold-bg', 'c-hold-fg', 'c-warn-bg', 'c-warn-fg', 'c-free-bg', 'c-free-fg'];
    expect(names.filter((n) => !DARK.has(`--${n}`))).toEqual([]);
    expect(names.map((n) => val(`--${n}`, DARK))).toEqual(['#0f1612', '#18211b', '#eef1ea', '#bfc8be', '#2c362f', '#cdeb6a', '#3a140c', '#ffd9cc', '#33260a', '#ffe7a8', '#17301c', '#d4f0b0']);
  });
  it('dark text pairs reach 7:1', () => {
    const d = (n: string) => val(`--${n}`, DARK);
    for (const bg of ['c-bg', 'c-surface']) { expect(ratio(d('c-ink'), d(bg))).toBeGreaterThanOrEqual(7); expect(ratio(d('c-ink-2'), d(bg))).toBeGreaterThanOrEqual(7); }
    for (const s of ['hold', 'warn', 'free']) expect(ratio(d(`c-${s}-fg`), d(`c-${s}-bg`))).toBeGreaterThanOrEqual(7);
    expect(ratio(d('c-bg'), d('c-accent'))).toBeGreaterThanOrEqual(7);
  });
  it('nothing turns it on: no prefers-color-scheme rule in any stylesheet, no code or html sets data-theme', () => {
    const css = walk('ui').filter((f) => f.endsWith('.css')).map((f) => read(f)).join('\n');
    expect(strip(css)).not.toMatch(/prefers-color-scheme/);
    const setters = walk('.').filter((f) => /\.tsx?$/.test(f)).filter((f) => /data-theme|dataset\.theme/.test(read(f)));
    expect(setters).toEqual([]);
    expect(readFileSync(new URL('../../index.html', import.meta.url), 'utf8')).not.toMatch(/data-theme/);
  });
});
