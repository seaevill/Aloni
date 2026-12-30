import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

// Sun-readable UI (Bora): text contrast >= 7:1 (WCAG AAA), borders/icons >= 3:1.
// Every colour used in styles.css must be listed here, so a new colour cannot slip in without a contrast check.
const css = ['tokens.css', 'styles.css'].map((f) => readFileSync(new URL(`../../src/ui/${f}`, import.meta.url), 'utf8')).join('\n'); // the colours live in tokens.css
// An old name may read a v2 name (dv-3: `--bg:var(--c-bg)`): follow the chain to the first literal colour, so the pair that is checked is the value the screens really get.
const token = (name: string, depth = 0): string => {
  const raw = new RegExp(`--${name}:\\s*([^;}]+)`).exec(css)?.[1]?.trim() ?? '';
  const alias = /^var\(--([\w-]+)\)$/.exec(raw)?.[1];
  if (alias && depth < 6) return token(alias, depth + 1);
  return /^#[0-9a-fA-F]{3,6}$/.test(raw) ? raw : '';
};

const lum = (hex: string) => {
  const h = hex.replace('#', '');
  const full = h.length === 3 ? [...h].map((c) => c + c).join('') : h;
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(full.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const ratio = (a: string, b: string) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };

// the dark values of the v2 palette live in html[data-theme="dark"] (off until dt-11); they are held to the same bar
const darkCss = /html\[data-theme="dark"\]\s*\{([^{}]*)\}/.exec(css)?.[1] ?? '';
const dark = (name: string): string => new RegExp(`--${name}:\\s*(#[0-9a-fA-F]{3,6})`).exec(darkCss)?.[1] ?? '';
const BG = token('bg'), CARD = token('card'), FG = token('fg'), GREEN = token('green'), WARN = token('c-hold-fg'), LINE = token('line'), FIELD = token('field');
const MUTED = token('muted'), TAB = token('tab'), AMBER_BG = token('c-warn-bg'), AMBER_FG = token('c-warn-fg'), DANGER = token('c-hold-fg'), CALM_BG = token('calm-bg'), CALM_FG = token('calm-fg'), FOREST2 = token('forest-2'), LIME = token('lime'), ON_LIME = token('on-lime');
const TEXT: Array<[string, string, string]> = [
  ['text on page', FG, BG], ['text on card', FG, CARD],
  ['muted text on page', MUTED, BG], ['muted text on card', MUTED, CARD],
  ['tab label', TAB, BG], ['active tab label', FOREST2, BG], ['active tab icon pill (lime is only a fill)', ON_LIME, LIME], ['active tab / secondary button / message', GREEN, CARD], ['message on page', GREEN, BG],
  ['primary button', '#fff', GREEN], ['danger button', WARN, CARD], ['badge', '#fff', WARN], ['draft banner and sync chip', AMBER_FG, AMBER_BG], ['toast', '#fff', FG], ['blocked badge', '#fff', DANGER], ['calm chip', CALM_FG, CALM_BG],
  ['chip hold', token('c-hold-fg'), token('c-hold-bg')], ['chip blocked', token('c-blocked-fg'), token('c-blocked-bg')], ['chip frost', token('c-frost-fg'), token('c-frost-bg')], ['chip ready / lime-soft surface', token('lime-soft-fg'), token('lime-soft')],
  ['chip unknown (text on card)', token('c-unknown-fg'), CARD], ['chip warn / unsigned (amber)', AMBER_FG, AMBER_BG],
  ['share card: number and date (ink) on the sage page', token('brand-ink'), token('brand-sage')], ['share card: name and handle (forest) on the sage page', token('brand-forest'), token('brand-sage')],
  ['share card / splash: forest seams and disc against the lime stones', token('brand-forest'), token('brand-lime')],
  ['QR code ink on its white square (a scanner needs more than text does)', token('qr-ink'), '#fff'],
  ['v2: free chip', token('c-free-fg'), token('c-free-bg')], ['v2: white on brand (primary button)', '#fff', token('c-brand')], ['dv-15b: white on the deep green of the primary button', '#fff', token('btn-deep')], ['dv-15b: dark green label on the brand tint (secondary button)', GREEN, token('c-brand-tint')], ['v2: ink-2 on surface-2 (inset well)', token('c-ink-2'), token('c-surface-2')], ['v2: brand on its tint (selected tab pill)', token('c-brand'), token('c-brand-tint')], ['v2: neutral chip', token('c-neutral-fg'), token('c-neutral-bg')],
  ['share card: forest on the soft lime (picture colours do not follow the theme)', token('brand-forest'), token('brand-soft')], ['share card: amber ink on amber', token('brand-amber-ink'), token('brand-amber')],
  ['v2 dark (off until dt-11): ink on bg', dark('c-ink'), dark('c-bg')], ['v2 dark: ink-2 on surface', dark('c-ink-2'), dark('c-surface')], ['v2 dark: ink on surface', dark('c-ink'), dark('c-surface')], ['v2 dark: ink on accent', dark('c-bg'), dark('c-accent')],
  ['v2 dark: hold', dark('c-hold-fg'), dark('c-hold-bg')], ['v2 dark: warn', dark('c-warn-fg'), dark('c-warn-bg')], ['v2 dark: free', dark('c-free-fg'), dark('c-free-bg')], ['v2 dark: line is decorative, ink-2 on line', dark('c-ink-2'), dark('c-line')],
  ['white on the dark band', '#fff', FOREST2], ['white on a dark weather tile', '#fff', token('card-on-dark')],
];

describe('colour contrast', () => {
  for (const [name, fg, bg] of TEXT) it(`${name} >= 7:1`, () => expect(ratio(fg, bg), `${fg} on ${bg}`).toBeGreaterThanOrEqual(7));
  it('input borders and the active-tab bar are >= 3:1 (the card hairline is decorative)', () => {
    expect(ratio(FIELD, CARD)).toBeGreaterThanOrEqual(3);
    expect(ratio(FIELD, BG)).toBeGreaterThanOrEqual(3);
    expect(ratio(GREEN, CARD)).toBeGreaterThanOrEqual(3);
    expect(ratio(token('leaf'), CARD)).toBeGreaterThanOrEqual(3);          // the leaf marker above the current tab (Field Atelier P0)
  });
  it('hata-70: the dashed border of an «unknown» chip is a real signal, not a hairline (the old #dedcd2 was 1.37:1 on white)', () => expect(token('c-unknown-border')).not.toBe(LINE));
  it('every colour in styles.css is covered by a pair above', () => {
    const listed = new Set([...TEXT.flat(), LINE, FIELD, token('leaf'), token('c-unknown-border')].map((c) => c.toLowerCase().replace(/^#(\w)(\w)(\w)$/, '#$1$1$2$2$3$3')));
    const used = [...css.matchAll(/#[0-9a-fA-F]{3,6}\b/g)].map((m) => m[0].toLowerCase().replace(/^#(\w)(\w)(\w)$/, '#$1$1$2$2$3$3'));
    expect(used.filter((c) => !listed.has(c))).toEqual([]);
  });
});

describe('translucent tab bar', () => {
  // the bar is slightly see-through; the worst case is the darkest thing that can scroll beneath it (the dark band). Text on it must still be >= 7:1 (Codex Y9: 34 of 80 samples were below, minimum 5.58).
  it('tab text stays >= 7:1 on the bar even over the darkest content', () => {
    const m = /--bar:\s*rgba\((\d+),\s*(\d+),\s*(\d+),\s*([0-9.]+)\)/.exec(css);
    expect(m, '--bar must be an rgba() colour').not.toBeNull();
    const [r, g, b, a] = [Number(m![1]), Number(m![2]), Number(m![3]), Number(m![4])];
    const under = FOREST2.replace('#', ''); const u = [0, 2, 4].map((i) => parseInt(under.slice(i, i + 2), 16));
    const mix = [r, g, b].map((c, i) => Math.round(a * c + (1 - a) * u[i]!));
    const hex = `#${mix.map((c) => c.toString(16).padStart(2, '0')).join('')}`;
    expect(ratio(TAB, hex), `tab text ${TAB} on the bar over the dark band = ${hex}`).toBeGreaterThanOrEqual(7);
  });
});

// hata-70 (graphic designer review F2/F4): status borders and icons are non-text signals, WCAG 1.4.11 asks >= 3:1 against what they sit on.
// The same pairs are evaluated with the «Φως ημέρας» (Sun mode) tokens: html[data-sun] overrides some names and the rest fall through to :root.
const sunBlock = /html\[data-sun\]\s*\{([^{}]*)\}/.exec(css)?.[1] ?? '';
const sunToken = (name: string): string => {
  const raw = new RegExp(`--${name}:\\s*([^;}]+)`).exec(sunBlock)?.[1]?.trim() ?? '';
  return /^#[0-9a-fA-F]{3,6}$/.test(raw) ? raw : token(name);
};
describe('non-text status signals >= 3:1 (normal and Sun mode)', () => {
  const sets: Array<[string, (n: string) => string]> = [['normal', token], ['Sun mode', sunToken]];
  for (const [mode, t] of sets) {
    const PAIRS: Array<[string, string, string]> = [
      ['unknown border on a card (white)', t('c-unknown-border'), t('card')],
      ['unknown border on the page', t('c-unknown-border'), t('bg')],
      ['unknown border on the amber fill', t('c-unknown-border'), t('c-warn-bg')],
      ['held (red) border on a card', t('c-hold-fg'), t('card')],
      ['held icon on its pale fill', t('c-hold-fg'), t('c-hold-bg')],
      ['REI / blocked fill on a card', t('c-blocked-bg'), t('card')],
      ['free icon on its pale fill', t('c-free-fg'), t('c-free-bg')],
      ['free leaf marker on a card', t('leaf'), t('card')],
    ];
    for (const [name, fg, bg] of PAIRS) it(`${mode}: ${name} >= 3:1`, () => expect(ratio(fg, bg), `${fg} on ${bg}`).toBeGreaterThanOrEqual(3));
  }
  it('Sun mode does not paint the unknown border lighter than normal mode', () => expect(ratio(sunToken('c-unknown-border'), sunToken('card'))).toBeGreaterThanOrEqual(ratio(token('c-unknown-border'), token('card'))));
});
