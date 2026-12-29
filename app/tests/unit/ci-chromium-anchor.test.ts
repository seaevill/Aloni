import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import config from '../../playwright.config';

// hata-183: the scroll-anchoring fix is for engines that are not WebKit, and CI's other browser tests run WebKit. Its spec has to RUN somewhere in CI:
// these are the ways it could quietly stop doing so (a skip, no Chromium project, CI narrowed to one project).
const FILE = 'hata-183-anchor-under-bar.spec.ts';
const FLICKER = 'hata-179-title-flicker.spec.ts';
const read = (path: string) => readFileSync(new URL(path, import.meta.url), 'utf8');
const matches = (pattern: unknown, file: string) => [pattern].flat().some((one) => one instanceof RegExp && one.test(file));

describe('hata-183: the anchoring spec runs in CI', () => {
  const projects = (file: string) => (config.projects ?? []).filter((p) => (p.testMatch === undefined || matches(p.testMatch, file)) && !matches(p.testIgnore, file));
  const runs = projects(FILE);

  it('exactly one project runs it, and that one is Chromium', () => {
    expect(runs.map((p) => p.use?.browserName)).toEqual(['chromium']);
  });

  it('the hata-179 flicker guard runs in WebKit and in Chromium, where the bar is measured', () => {
    expect(projects(FLICKER).map((p) => p.name)).toEqual(['app', 'chromium']);
  });

  it('neither spec skips anything', () => {
    for (const file of [FILE, FLICKER]) expect(read(`../e2e/${file}`)).not.toMatch(/\.(skip|fixme|only)\b/);
  });

  it('CI does not narrow the run to some projects', () => {
    expect(read('../../../.github/workflows/ci.yml')).not.toContain('--project');
  });
});
