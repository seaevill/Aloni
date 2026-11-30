import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

// dv-4 (design v2 PLAN §3, Type): system font stack (Hindi: Noto Sans Devanagari first), no Commissioner, scale 34 · 28 · 20 · 17 · 16 · 14 px in rem, weight at most 700, tabular numbers.
const SRC = new URL('../../src/', import.meta.url);
const files = (dir: string, ext: RegExp): string[] => readdirSync(new URL(dir, SRC), { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? files(`${dir}${e.name}/`, ext) : ext.test(e.name) ? [`${dir}${e.name}`] : []));
const read = (rel: string): string => readFileSync(new URL(rel, SRC), 'utf8');
const tokens = read('ui/tokens.css');
const SCALE = [34, 28, 20, 17, 16, 14];
const px = (v: string): number => (v.endsWith('rem') ? Number.parseFloat(v) * 16 : Number.parseFloat(v));

/** Every font weight a source file asks for: «font-weight: 800», the font shorthand («font: 800 16px x») and the SVG attribute font-weight="800". */
function weightsIn(text: string): number[] {
  const w = [...text.matchAll(/font-weight\s*[:=]\s*["']?(\d{3})/g)].map((m) => Number(m[1]));
  const sh = [...text.matchAll(/(?:^|[;{\s])font\s*:\s*(?:[a-z-]+\s+)*(\d{3})\s/g)].map((m) => Number(m[1]));
  return [...w, ...sh];
}

describe('weights: nothing above 700 anywhere in src', () => {
  it('no CSS rule, inline style or SVG text asks for 800 or 900', () => {
    const all = [...files('', /\.(css|tsx|ts)$/)];
    expect(all.length).toBeGreaterThan(50);
    const over = all.flatMap((f) => weightsIn(read(f)).filter((n) => n > 700).map((n) => `${f}: ${n}`));
    expect(over).toEqual([]);
  });
  it('escape attempt: the scan sees the three spellings', () => {
    expect(weightsIn('.a{font-weight: 800} <text font-weight="900"/> .b{font:800 16px x}')).toEqual([800, 900, 800]);
  });
});

describe('fonts: system stack, Commissioner is gone', () => {
  it('--font is the system stack; --font-hi puts Noto Sans Devanagari first; neither names Commissioner', () => {
    const font = /--font:([^;]+);/.exec(tokens)?.[1] ?? '';
    const hi = /--font-hi:([^;]+);/.exec(tokens)?.[1] ?? '';
    expect(font.startsWith('-apple-system')).toBe(true);
    expect(font).toMatch(/Roboto/);
    expect(hi.startsWith('"Noto Sans Devanagari"')).toBe(true);
    expect(`${font}${hi}`).not.toMatch(/Commissioner/);
  });
  it('no @font-face for Commissioner, no Commissioner file, no code that still asks for it; the Hindi font stays', () => {
    const css = read('ui/fonts.css');
    expect(css).not.toMatch(/Commissioner/);
    expect(css).toMatch(/Noto Sans Devanagari/);
    expect(readdirSync(new URL('fonts/', SRC)).filter((f) => /commissioner/i.test(f))).toEqual([]);
    const users = files('', /\.(tsx|ts|css)$/).filter((f) => /Commissioner/.test(read(f)) && !f.startsWith('fonts/'));
    expect(users).toEqual([]);
    expect(existsSync(new URL('fonts/noto-sans-devanagari-devanagari-wght-normal.woff2', SRC))).toBe(true);
  });
});

describe('scale: 34 · 28 · 20 · 17 · 16 · 14 px', () => {
  it('the --t-* sizes are exactly the scale, in rem', () => {
    const t = [...tokens.matchAll(/--t-(display|title|h2|row|body|meta):([\d.]+rem)/g)].map((m) => px(m[2]!));
    expect(t).toEqual(SCALE);
  });
  it('every --fs-* size token is a step of the scale, and in rem so Sun mode still scales it', () => {
    const fs = [...tokens.matchAll(/--fs-[a-z0-9]+:([\d.]+)(rem|px)/g)];
    expect(fs.length).toBeGreaterThanOrEqual(12);
    expect(fs.filter((m) => m[2] !== 'rem').map((m) => m[0])).toEqual([]);
    expect(fs.map((m) => px(`${m[1]}${m[2]}`)).filter((n) => !SCALE.includes(n))).toEqual([]);
  });
  it('body and form controls carry tabular numbers', () => {
    const css = read('ui/styles.css');
    expect(css).toMatch(/html, body \{[^}]*font-variant-numeric:\s*tabular-nums/);
    expect(css).toMatch(/input, select, textarea, button \{[^}]*font-variant-numeric:\s*tabular-nums/);
  });
});
