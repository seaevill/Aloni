import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { inputsHash, lastInputDate } from '../../build-id';

// The build id must move when the app changes and ONLY then (hata-92); the date must come from git history that can be trusted, and be empty (stable) when it cannot.
let dir = '';
const run = (cwd: string, date: string, ...args: string[]) => execFileSync('git', args, { cwd, stdio: 'pipe', env: { ...process.env, GIT_AUTHOR_NAME: 't', GIT_AUTHOR_EMAIL: 't@example.invalid', GIT_COMMITTER_NAME: 't', GIT_COMMITTER_EMAIL: 't@example.invalid', GIT_AUTHOR_DATE: date, GIT_COMMITTER_DATE: date } }).toString();
const put = (rel: string, text: string) => { mkdirSync(join(dir, rel, '..'), { recursive: true }); writeFileSync(join(dir, rel), text); };
const commit = (date: string) => { run(dir, date, 'add', '-A'); run(dir, date, 'commit', '-q', '-m', 'c'); };

beforeAll(() => {
  dir = mkdtempSync(join(tmpdir(), 'aloni-build-id-'));
  run(dir, '2026-01-05T23:30:00Z', 'init', '-q');
  put('app/src/main.ts', 'export const a = 1;\n'); put('package.json', '{}\n'); put('package-lock.json', '{}\n');
  commit('2026-01-05T23:30:00Z');
});
afterAll(() => rmSync(dir, { recursive: true, force: true }));

describe('build id', () => {
  it('is the content hash and the UTC day of the last commit that touched an input', () => {
    const hash = inputsHash(dir);
    expect(hash).toMatch(/^[0-9a-f]{7}$/);
    expect(lastInputDate(dir)).toBe('2026-01-05');
    put('docs/x.md', 'a'); put('takimlar/aloni-gelistirme/durum.json', '{}'); put('app/tests/e2e/a.spec.ts', 'x'); put('app/README.md', 'x'); put('packages/rules-core/tests/t.test.ts', 'x');
    commit('2026-02-07T10:00:00Z');
    expect(inputsHash(dir)).toBe(hash);
    expect(lastInputDate(dir)).toBe('2026-01-05');
  });
  it('ignores every git-ignored build output under app/ (dist, dist-e2e, dev-dist, test-results, screenshots, playwright-report)', () => {
    const hash = inputsHash(dir);
    for (const d of ['dist', 'dist-e2e', 'dev-dist', 'test-results', 'screenshots', 'playwright-report']) put(`app/${d}/a.js`, 'x');
    expect(inputsHash(dir)).toBe(hash);
    rmSync(join(dir, 'app/dist'), { recursive: true }); for (const d of ['dist-e2e', 'dev-dist', 'test-results', 'screenshots', 'playwright-report']) rmSync(join(dir, 'app', d), { recursive: true });
  });
  it('changes when an app source, the rules package, the demo data or the lockfile changes', () => {
    const hash = inputsHash(dir);
    for (const [rel, text] of [['app/src/main.ts', 'export const a = 2;\n'], ['packages/rules-core/src/index.ts', 'export {};\n'], ['reference/prototype/data.json', '{}'], ['package-lock.json', '{"a":1}']] as const) {
      put(rel, text);
      const next = inputsHash(dir);
      expect(next, rel).not.toBe(hash);
      run(dir, '2026-03-01T00:00:00Z', 'checkout', '--', '.'); run(dir, '2026-03-01T00:00:00Z', 'clean', '-fdq');
      expect(inputsHash(dir), `restored after ${rel}`).toBe(hash);
    }
  });
  it('a shallow clone and a folder without git give an empty date (stable), never a per-merge one', () => {
    const shallow = mkdtempSync(join(tmpdir(), 'aloni-build-id-sh-'));
    try {
      run(tmpdir(), '2026-03-01T00:00:00Z', 'clone', '-q', '--depth', '1', `file://${dir}`, shallow);
      expect(lastInputDate(shallow)).toBe('');
      expect(inputsHash(shallow)).toBe(inputsHash(dir));
    } finally { rmSync(shallow, { recursive: true, force: true }); }
    expect(lastInputDate(tmpdir())).toBe('');
  });
});
