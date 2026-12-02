import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

// hata-92 (2026-12-02): __APP_VERSION__ used to be the git commit, so EVERY merge (even a docs-only one) changed the entry chunk, the Workbox precache manifest and the service worker,
// and every phone re-downloaded everything: 55 deploys in one night = 55 windows to install a service worker across a deploy (hata-91). This test runs the REAL Vite build on a temporary
// git copy of the app's inputs: a commit that touches no build input must give byte-identical output, a commit that changes the app must give a different entry chunk and service worker.
const SRC = new URL('../../../', import.meta.url).pathname;
const COPY = ['app/src', 'app/public', 'app/index.html', 'app/package.json', 'app/tsconfig.json', 'app/vite.config.ts', 'app/build-id.ts', 'packages/rules-core/src', 'packages/rules-core/package.json', 'reference/prototype/data.json', 'package.json', 'package-lock.json'];
const GIT_ENV = { ...process.env, GIT_AUTHOR_NAME: 't', GIT_AUTHOR_EMAIL: 't@example.invalid', GIT_COMMITTER_NAME: 't', GIT_COMMITTER_EMAIL: 't@example.invalid' };

let dir = '';
const git = (date: string, ...args: string[]) => execFileSync('git', args, { cwd: dir, env: { ...GIT_ENV, GIT_AUTHOR_DATE: date, GIT_COMMITTER_DATE: date }, stdio: 'pipe' }).toString();
const commit = (date: string, msg: string) => { git(date, 'add', '-A'); git(date, 'commit', '-q', '-m', msg); };

/** Every file of one build: path -> sha256. Equal maps = byte-identical output. */
const buildTree = (name: string): Map<string, string> => {
  const out = join(dir, name);
  execFileSync(process.execPath, [join(dir, 'node_modules/vite/bin/vite.js'), 'build', '--outDir', out, '--emptyOutDir'], { cwd: join(dir, 'app'), env: { ...process.env, NODE_ENV: 'production' }, stdio: 'pipe' });
  const files = new Map<string, string>();
  const walk = (d: string) => { for (const e of readdirSync(d)) { const p = join(d, e); if (statSync(p).isDirectory()) walk(p); else files.set(p.slice(out.length + 1), createHash('sha256').update(readFileSync(p)).digest('hex')); } };
  walk(out);
  return files;
};
const entry = (t: Map<string, string>) => [...t.keys()].filter((f) => /^assets\/index-.*\.js$/.test(f));

beforeAll(() => {
  dir = mkdtempSync(join(tmpdir(), 'aloni-stable-build-'));
  for (const p of COPY.filter((f) => existsSync(join(SRC, f)))) { mkdirSync(join(dir, p, '..'), { recursive: true }); cpSync(join(SRC, p), join(dir, p), { recursive: true }); }
  // dependencies: link the installed ones; the workspace package @aloni/rules-core must point at the COPY, not at the real checkout
  mkdirSync(join(dir, 'node_modules/@aloni'), { recursive: true });
  for (const e of readdirSync(join(SRC, 'node_modules'))) if (e !== '@aloni') symlinkSync(join(SRC, 'node_modules', e), join(dir, 'node_modules', e));
  symlinkSync(join(dir, 'packages/rules-core'), join(dir, 'node_modules/@aloni/rules-core'));
  if (existsSync(join(SRC, 'app/node_modules'))) symlinkSync(join(SRC, 'app/node_modules'), join(dir, 'app/node_modules'));
  writeFileSync(join(dir, '.gitignore'), 'node_modules\nout-*\n');
  git('2026-01-05T10:00:00Z', 'init', '-q');
  commit('2026-01-05T10:00:00Z', 'app');
}, 120_000);
afterAll(() => { if (dir) rmSync(dir, { recursive: true, force: true }); });

describe('a merge that changes no build input does not change the deployed app', () => {
  it('docs / durum.json / tests only: byte-identical output, same entry chunk, same service worker and precache manifest; an app change changes them', () => {
    const before = buildTree('out-1');
    expect(entry(before)).toHaveLength(1);
    expect(before.has('sw.js')).toBe(true);

    mkdirSync(join(dir, 'docs'), { recursive: true });
    writeFileSync(join(dir, 'docs/DECISIONS.md'), '# a docs-only change\n');
    mkdirSync(join(dir, 'takimlar'), { recursive: true });
    writeFileSync(join(dir, 'takimlar/durum.json'), '{"sirada":[]}\n');
    mkdirSync(join(dir, 'app/tests/unit'), { recursive: true });
    writeFileSync(join(dir, 'app/tests/unit/x.test.ts'), '// tests are not build inputs\n');
    commit('2026-02-07T10:00:00Z', 'docs only');
    const afterDocs = buildTree('out-2');
    expect(entry(afterDocs)).toEqual(entry(before));
    expect(afterDocs.get('sw.js')).toBe(before.get('sw.js'));
    expect([...afterDocs]).toEqual([...before]);

    const en = join(dir, 'app/src/i18n/en.json');
    writeFileSync(en, readFileSync(en, 'utf8').replace('"more.version": "{name} · version {v}"', '"more.version": "{name} · build {v}"'));
    commit('2026-03-09T10:00:00Z', 'app change');
    const afterApp = buildTree('out-3');
    expect(entry(afterApp)).toHaveLength(1);
    expect(entry(afterApp)).not.toEqual(entry(before));
    expect(afterApp.get('sw.js')).not.toBe(before.get('sw.js'));
  }, 400_000);
});

// hata-97 (2026-12-02): every /assets/ name was changed ONCE (suffix -r1), so no current name matches an answer a phone cached under it (an index.html stored under
// a script's name in the HTTP cache or in the service worker's precache, hata-91). The names must never go back to the suffix-less ones those phones hold.
describe('every built asset carries the rename suffix (hata-97)', () => {
  it('all files under assets/ end in -r1, and so do the precache entries of sw.js', () => {
    const tree = buildTree('out-salt');
    const assets = [...tree.keys()].filter((f) => f.startsWith('assets/'));
    expect(assets.length).toBeGreaterThan(10);
    expect(assets.filter((f) => !/-r1\.[a-z0-9]+$/.test(f))).toEqual([]);
    const sw = readFileSync(join(dir, 'out-salt', 'sw.js'), 'utf8');
    const precached = [...sw.matchAll(/url:"(assets\/[^"]+)"/g)].map((m) => m[1]);
    expect(precached.length).toBeGreaterThan(10);
    expect(precached.filter((u) => !/-r1\.[a-z0-9]+$/.test(u))).toEqual([]);
  }, 200_000);
});
