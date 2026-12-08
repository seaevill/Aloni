import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { APP_NAME, APP_NAME_EL } from '../../src/config';
import { dictionaries, ensureLang, lang } from '../../src/i18n';
import { docTitle, sectionKey } from '../../src/pwa/title';

// dt-9 (bulgular 81, 83-85): one title per screen, the status bar and the install splash in the page's own colour, the landscape notch respected.
const read = (rel: string) => readFileSync(new URL(`../../${rel}`, import.meta.url), 'utf8');
const pageColour = /--c-bg:\s*(#[0-9a-fA-F]{6})/.exec(read('src/ui/tokens.css'))![1].toLowerCase();

describe('dt-9: document title', () => {
  it('each tab has its own title «<tab> · Αλώνι», the name read from config.ts', () => {
    const tabs = ['today', 'crops', 'parcels', 'orders', 'stock', 'more'] as const;
    const titles = tabs.map((id) => docTitle(sectionKey(id, false)));
    expect(new Set(titles).size).toBe(tabs.length);
    for (const [i, id] of tabs.entries()) expect(titles[i], id).toBe(`${dictionaries.el[sectionKey(id, false)!]} · ${APP_NAME_EL}`);
    expect(titles[2]).toBe('Χωράφια · Αλώνι');
  });
  it('no section (sign-in, first run) is the bare name, never an empty title', () => {
    expect(docTitle(undefined)).toBe(APP_NAME_EL);
  });
  it('the worker screen takes the worker title from the existing key (Hindi on a Hindi phone)', async () => {
    expect(sectionKey('today', true)).toBe('worker.title');
    await ensureLang('hi');
    lang.value = 'hi';
    try { expect(docTitle('worker.title')).toBe(`${dictionaries.hi['worker.title']} · ${APP_NAME}`); } finally { lang.value = 'el'; }
  });
});

describe('dt-9: status bar, splash and landscape notch', () => {
  const html = read('index.html');
  it('theme-color is the page colour token and the status bar style is declared', () => {
    expect(/<meta name="theme-color" content="(#[0-9a-fA-F]{6})"/.exec(html)![1].toLowerCase()).toBe(pageColour);
    expect(html).toMatch(/<meta name="apple-mobile-web-app-status-bar-style" content="default"/);
  });
  it('the manifest colours come from the same token, not from literals', () => {
    const cfg = read('vite.config.ts');
    expect(cfg).not.toMatch(/#edf2e8|#134a2b/);
    expect(cfg).toMatch(/background_color:\s*PAGE_COLOUR/);
    expect(cfg).toMatch(/theme_color:\s*PAGE_COLOUR/);
  });
  it('every element pinned to a screen edge keeps clear of the notch sides', () => {
    const css = read('src/ui/styles.css') + read('src/ui/ds/ds.css');
    const rule = (sel: string) => css.split('\n').find((l) => l.startsWith(sel)) ?? '';
    for (const sel of ['nav.tabs {', '.toast {', '.offline-note {']) {
      expect(rule(sel), sel).toMatch(/safe-area-inset-left/);
      expect(rule(sel), sel).toMatch(/safe-area-inset-right/);
    }
    expect(rule('.quick-fab {')).toMatch(/right:max\(var\(--sp-16\), env\(safe-area-inset-right\)\)/);      // the button sits at the right edge only
  });
});
