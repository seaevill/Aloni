import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

// hata-161 / hata-161b: a hint like «(Άλλα → Αρχείο ψεκασμών)» tells the owner where to tap. Every step must be the EXACT text of a real
// menu row / screen heading, in the SAME language as the hint, and sit under the step before it (the real nesting of the app).
// Hindi (hi.json) is not scanned: «Άλλα → जानकारी» in worker.data.full is Bora's own decision.
const DIR = new URL('../../src/i18n/', import.meta.url);
const LANGS = ['el', 'tr', 'en'] as const;
const read = (f: string): Record<string, string> => { try { return JSON.parse(readFileSync(new URL(f, DIR), 'utf8')); } catch { return {}; } };
const dict = (l: string) => ({ ...read(`${l}.json`), ...read(`ui.${l}.json`), ...read(`cx.${l}.json`), ...read(`tb.${l}.json`) });

/** The real nesting, from the code: More.tsx rows (and the screens they open), MoreSettings.tsx → Backup.tsx heading, OrdersTab.tsx (tab title, the customers row; Orders.tsx heading «Διαθέσιμες κλούβες»).
 *  A key is a root when it opens a tab or the menu; its children are the rows/headings found inside it. A leaf has no children: nothing may follow a leaf. */
interface Tree { [key: string]: Tree }
const TREE: Tree = {
  'more.title': {                                                       // the «Άλλα» tab (More.tsx)
    'register.open': {}, 'tab.stock': {}, 'ui.money.open': {}, 'workers.open': {}, 'photos.title': {}, 'more.info': {},
    'more.settings': { 'more.workerView': {}, 'backup.title': {} },     // MoreSettings.tsx: the Demo-only row «Προβολή εργάτη» (dv-11b) and <Backup/> whose heading is backup.title
  },
  'ui.tab.orders': { 'ui.cust.open': {}, 'orders.title': {} },          // the «Παραγγελίες» tab (OrdersTab.tsx, nav.ts)
};

/** After the last step only the end of the text or a closing punctuation mark may follow (a longer name, a suffix or more words are not this name). */
const CLOSE = /^(?:$|[).,;:!?·»”’\]…])/;
/** Any arrow-like joiner; only « → » (space, U+2192, space) is accepted. */
const ARROWS = /->|=>|[→⇒➔➜➝➞⟶]/g;
const HAS_ARROW = /->|=>|[→⇒➔➜➝➞⟶]/;
const ARROW = ' → ';

/** Every «Root → step → step» path in a text; returns what is wrong (empty = all paths real). */
function badPaths(text: string, tree: Tree, name: (key: string) => string): string[] {
  const bad: string[] = [];
  const done = new Set<number>();
  const byLen = (t: Tree) => Object.keys(t).map((k) => ({ k, n: name(k) })).sort((a, b) => b.n.length - a.n.length);
  const roots = byLen(tree);
  const snippet = (at: number) => text.slice(at).split(/[).;]|\s→/)[0].slice(0, 40);
  for (const m of text.matchAll(ARROWS)) {
    const i = m.index;
    if (done.has(i)) continue;
    if (m[0] !== '→' || text.slice(i - 1, i + 2) !== ARROW) { bad.push(`arrow «${text.slice(Math.max(0, i - 8), i + 10)}» is not « → »`); continue; }
    const before = text.slice(0, i - 1);
    const root = roots.find((r) => before.endsWith(r.n) && (before.length === r.n.length || /[^\p{L}\p{N}]$/u.test(before.slice(0, before.length - r.n.length))));
    if (!root) { bad.push(`unknown start «${before.split(/[\s(]+/).pop() ?? ''}»`); continue; }
    let node = tree[root.k];
    let at = i;                                       // index of the arrow being followed
    for (;;) {
      done.add(at);
      const from = at + 2;
      const rest = text.slice(from);
      const hit = byLen(node).find((c) => rest.startsWith(c.n) && (CLOSE.test(rest.slice(c.n.length)) || rest.startsWith(ARROW, c.n.length)));
      if (!hit) { bad.push(`«${snippet(from)}» is not a step under «${text.slice(i - 1 - root.n.length, at - 1)}»`); break; }
      node = node[hit.k];
      const end = from + hit.n.length;
      if (!text.startsWith(ARROW, end)) break;
      at = end + 1;
    }
  }
  return bad;
}

/** What each hint is MEANT to open: the full path as keys. A hint to a real screen that is the WRONG screen fails here. */
const DESTINATIONS: Record<string, string[]> = {
  'spray.needs': ['more.title', 'workers.open'],
  'worker.data.full': ['more.title', 'more.info'],
  'ready.controller': ['more.title', 'more.info'],
  'ready.vat': ['more.title', 'register.open'],
  'golive.backup': ['more.title', 'more.settings', 'backup.title'],
  'harvest.cutby.none': ['more.title', 'workers.open'],
  'ui.install.warning': ['more.title', 'more.settings', 'backup.title'],
  'tomorrow.noimport': ['ui.tab.orders', 'orders.title'],
  'ui.money.customer.none': ['ui.tab.orders', 'ui.cust.open'],
};

describe('hata-161: every «→» step in a hint is a real screen name, in the right place', () => {
  for (const l of LANGS) {
    const d = dict(l);
    const name = (k: string) => d[k] ?? `<<missing ${k}>>`;
    it(`${l}: every path is « → »-joined, starts at a real root, nests like the app and ends cleanly`, () => {
      const problems: string[] = [];
      for (const [k, v] of Object.entries(d)) {
        if (!HAS_ARROW.test(v)) continue;
        for (const p of badPaths(v, TREE, name)) problems.push(`${l}:${k} ${p}`);
        if (!(k in DESTINATIONS)) problems.push(`${l}:${k} has a path but no entry in DESTINATIONS (edit app/tests/unit/menu-paths.test.ts: add the key to the DESTINATIONS map, with the full path of keys it must lead to)`);
      }
      expect(problems).toEqual([]);
    });

    it(`${l}: each hint leads to the screen it is meant for`, () => {
      for (const [k, path] of Object.entries(DESTINATIONS)) expect(d[k], `${l}:${k}`).toContain(path.map(name).join(ARROW));
    });

    it(`${l}: the screen names in the tree exist`, () => {
      const keys = (t: Tree): string[] => Object.entries(t).flatMap(([k, c]) => [k, ...keys(c)]);
      for (const k of keys(TREE)) expect(d[k], `${l}:${k}`).toBeTruthy();
    });
  }
});

describe('hata-161b: escape attempts (each of these used to slip through)', () => {
  const T: Tree = { More: { Workers: {}, Settings: { Backup: {} } }, Orders: { Customers: {} } };
  const bad = (s: string) => badPaths(s, T, (k) => k);
  it('real paths pass', () => {
    expect(bad('(More → Workers).')).toEqual([]);
    expect(bad('Go to More → Settings → Backup. Then Orders → Customers, please')).toEqual([]);
    expect(bad('a (More → Settings → Backup) b')).toEqual([]);
    expect(bad('More → Workers')).toEqual([]);
  });
  it('extra text after a valid name is caught', () => {
    expect(bad('(More → Workers and more)')).not.toEqual([]);
    expect(bad('(More → Workersxyz)')).not.toEqual([]);
    expect(bad('More → Workers list')).not.toEqual([]);
    expect(bad('More → Settings → Backups')).not.toEqual([]);
  });
  it('a new or unknown start is caught', () => {
    expect(bad('(Menu → Workers)')).not.toEqual([]);
    expect(bad('(Orders2 → Customers)')).not.toEqual([]);
    expect(bad('(XMore → Workers)')).not.toEqual([]);
    expect(bad('(Άλλα → Workers)')).not.toEqual([]);
  });
  it('an ASCII or look-alike arrow is caught', () => {
    expect(bad('(More -> Workers)')).not.toEqual([]);
    expect(bad('(More => Workers)')).not.toEqual([]);
    expect(bad('(More→Workers)')).not.toEqual([]);
  });
  it('a real name under the wrong parent, or nested under a leaf, is caught', () => {
    expect(bad('(More → Backup)')).not.toEqual([]);
    expect(bad('(More → Customers)')).not.toEqual([]);
    expect(bad('(Orders → Workers)')).not.toEqual([]);
    expect(bad('(More → Workers → Information)')).not.toEqual([]);
  });
});
