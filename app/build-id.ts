import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

// The build id shown in Άλλα (and written into error reports and backups) must be a function of the build INPUTS only.
// hata-92 (2026-12-02): it used to be the git commit, so every merge, even a docs-only one, changed the entry chunk, the precache manifest and the
// service worker, and every phone re-downloaded the whole app (55 deploys in one night = 55 chances to install a service worker across a deploy).
// Paths are relative to the repository root. Keep in step with what the build reads (vite.config.ts, index.html, public/, src/, the rules-core workspace package,
// the prototype data imported by the demo, the lockfile that pins every dependency). Tests, docs, markdown and the task files are NOT inputs.
export const BUILD_INPUTS = ['app', 'packages/rules-core', 'reference/prototype/data.json', 'package.json', 'package-lock.json'];
const NOT_INPUTS = ['app/tests', 'app/dist', 'app/dist-e2e', 'app/dev-dist', 'app/test-results', 'app/screenshots', 'app/playwright-report', 'app/playwright.config.ts', 'packages/rules-core/tests', 'packages/rules-core/fixtures'];
const isInput = (rel: string): boolean => !NOT_INPUTS.some((p) => rel === p || rel.startsWith(`${p}/`)) && !rel.endsWith('.md') && !rel.split('/').includes('node_modules');

/** First 7 hex characters of a SHA-256 over the path and the bytes of every build input, in sorted order. */
export function inputsHash(root: string): string {
  const files: string[] = [];
  const walk = (rel: string): void => {
    if (!isInput(rel)) return;
    const abs = join(root, rel);
    if (!existsSync(abs)) return;
    if (statSync(abs).isDirectory()) { for (const e of readdirSync(abs)) walk(`${rel}/${e}`); } else files.push(rel);
  };
  BUILD_INPUTS.forEach(walk);
  const h = createHash('sha256');
  for (const rel of files.sort()) h.update(rel).update('\0').update(readFileSync(join(root, rel))).update('\0');
  return h.digest('hex').slice(0, 7);
}

/**
 * UTC date (YYYY-MM-DD) of the last commit that touched a build input, so a docs-only commit does not move it. Empty when git cannot say: no git, git refuses the
 * checkout, or a SHALLOW clone (there every path looks changed by the one commit that is present, which would bring the per-merge change back). Empty is stable.
 */
export function lastInputDate(root: string): string {
  const git = (...args: string[]): string => execFileSync('git', ['-C', root, ...args], { stdio: ['ignore', 'pipe', 'ignore'], env: { ...process.env, TZ: 'UTC' } }).toString().trim();
  try {
    if (git('rev-parse', '--is-shallow-repository') !== 'false') return '';
    const spec = [...BUILD_INPUTS, ...NOT_INPUTS.map((p) => `:(exclude)${p}`), ':(exclude,glob)**/*.md'];
    return git('log', '-1', '--format=%cd', '--date=format-local:%Y-%m-%d', '--', ...spec);
  } catch { return ''; }
}
