import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import config from '../../playwright.config';

// hata-183: the scroll-anchoring fix is for engines that are not WebKit, and CI's other browser tests run WebKit. Its spec has to RUN somewhere in CI:
// these are the ways it could quietly stop doing so (a skip, no Chromium project, CI narrowed to one project).
const FILE = 'hata-183-anchor-under-bar.spec.ts';
const read = (path: string) => readFileSync(new URL(path, import.meta.url), 'utf8');
const matches = (pattern: unknown) => [pattern].flat().some((one) => one instanceof RegExp && one.test(FILE));

describe('hata-183: the anchoring spec runs in CI', () => {
  const runs = (config.projects ?? []).filter((p) => (p.testMatch === undefined || matches(p.testMatch)) && !matches(p.testIgnore));

  it('exactly one project runs it, and that one is Chromium', () => {
    expect(runs.map((p) => p.use?.browserName)).toEqual(['chromium']);
  });

  it('the spec skips nothing', () => {
    expect(read(`../e2e/${FILE}`)).not.toMatch(/\.(skip|fixme|only)\b/);
  });

  it('CI does not narrow the run to some projects', () => {
    expect(read('../../../.github/workflows/ci.yml')).not.toContain('--project');
  });
});
