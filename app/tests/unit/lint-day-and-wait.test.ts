import { ESLint } from 'eslint';
import { fileURLToPath } from 'node:url';
import tseslint from 'typescript-eslint';
import { describe, expect, it } from 'vitest';
import dayAndWait from '../../../eslint/day-and-wait.js';
import { UTC_DAY_CUT, WAIT_FOR_TIMEOUT } from '../../../eslint/day-and-wait-baseline.js';

// lp-32 escape tests: each rule must fire on deliberately bad snippets and stay quiet on good ones. The real-config checks lint existing files with the snippet as their text (the type-aware parser needs a real project file).
const root = fileURLToPath(new URL('../../../', import.meta.url));
const run = async (rule: string, severity: 'error' | 'warn', code: string, file = 'app/src/zz-new.ts', options: unknown[] = []) => {
  const eslint = new ESLint({
    cwd: root, ignore: false, overrideConfigFile: true,
    overrideConfig: [{ files: ['**/*.ts'], languageOptions: { parser: tseslint.parser }, plugins: { d: dayAndWait }, rules: { [`d/${rule}`]: [severity, ...options] } }],
  });
  const [res] = await eslint.lintText(code, { filePath: file });
  return res.messages;
};

describe('lp-32 aloni/no-utc-day-cut', () => {
  const bad = [
    'const d = new Date().toISOString().slice(0, 10);',
    'const d = new Date(x).toISOString().substring(0, 10);',
    'const d = new Date(x).toISOString().substr(0, 10);',
    "const d = new Date(x).toISOString()['slice'](0, 10);",
    'const d = new Date(x)?.toISOString()?.slice(0, 10);',
    'const d = (new Date(x).toISOString()).slice(0,10);',
  ];
  for (const code of bad) it(`flags ${code}`, async () => {
    const m = await run('no-utc-day-cut', 'error', code);
    expect(m.map((x) => x.severity)).toEqual([2]);
    expect(m[0].message).toContain('athensDayOfInstant');
  });
  for (const code of ['const t = new Date(x).toISOString().slice(0, 16);', 'const d = s.slice(0, 10);', 'const d = new Date(x).toISOString().slice(11, 16);', 'const d = athensDayOfInstant(x);', 'const d = new Date(x).toISOString().slice(0, 10, 1);']) {
    it(`allows ${code}`, async () => expect(await run('no-utc-day-cut', 'error', code)).toEqual([]));
  }
  it('tolerates only the baseline count per file, the extra use is reported', async () => {
    const one = 'const a = new Date(x).toISOString().slice(0, 10);\n';
    const opt = [{ baseline: { 'app/src/old.ts': 1 } }];
    expect(await run('no-utc-day-cut', 'error', one, 'app/src/old.ts', opt)).toEqual([]);
    expect((await run('no-utc-day-cut', 'error', one + one, 'app/src/old.ts', opt)).map((m) => m.line)).toEqual([2]);
    expect(await run('no-utc-day-cut', 'error', one, 'app/src/other.ts', opt)).toHaveLength(1);
  });
});

describe('lp-32 aloni/no-wait-for-timeout', () => {
  for (const code of ['await page.waitForTimeout(300);', "await frame.waitForTimeout(1);", "await page['waitForTimeout'](50);", 'await this.page?.waitForTimeout(5);']) {
    it(`flags ${code}`, async () => expect((await run('no-wait-for-timeout', 'error', code, 'app/tests/e2e/zz.spec.ts')).map((x) => x.severity)).toEqual([2]));
  }
  for (const code of ['await page.waitForFunction(() => true);', 'await expect(page.getByTestId("a")).toBeVisible();', 'await new Promise((r) => setTimeout(r, 10));']) {
    it(`allows ${code}`, async () => expect(await run('no-wait-for-timeout', 'error', code, 'app/tests/e2e/zz.spec.ts')).toEqual([]));
  }
  it('tolerates only the baseline count per file', async () => {
    const w = 'await page.waitForTimeout(1);\n';
    const opt = [{ baseline: { 'app/tests/e2e/old.spec.ts': 2 } }];
    expect(await run('no-wait-for-timeout', 'error', w + w, 'app/tests/e2e/old.spec.ts', opt)).toEqual([]);
    expect((await run('no-wait-for-timeout', 'error', w + w + w, 'app/tests/e2e/old.spec.ts', opt)).map((m) => m.line)).toEqual([3]);
  });
});

describe('lp-32 aloni/no-bare-now', () => {
  for (const code of ['const a = Date.now();', 'const a = new Date();', 'const a = new Date().toISOString();', 'const a = Date.now() + 5;']) {
    it(`warns (severity 1, not an error) on ${code}`, async () => expect((await run('no-bare-now', 'warn', code, 'app/tests/unit/zz.test.ts')).map((x) => x.severity)).toEqual([1]));
  }
  for (const code of ["const a = new Date('2026-03-01T00:00:00Z');", 'const a = new Date(0);', 'const a = new Date(base + 1);', 'const a = Date.parse(s);', 'const a = Date.UTC(2026, 0, 1);']) {
    it(`allows ${code}`, async () => expect(await run('no-bare-now', 'warn', code, 'app/tests/unit/zz.test.ts')).toEqual([]));
  }
});

describe('lp-32 the rules are wired into the real configs', () => {
  const lint = async (code: string, file: string, config?: string) => {
    const [res] = await new ESLint({ cwd: root, ...(config ? { overrideConfigFile: config } : {}) }).lintText(code, { filePath: file });
    return res.messages.filter((m) => m.ruleId?.startsWith('aloni-day/'));
  };
  it('eslint.config.js: a new day cut in app/src and a new waitForTimeout in e2e are errors', async () => {
    const cut = await lint('export const d = (x: number): string => new Date(x).toISOString().slice(0, 10);\n', 'app/src/config.ts');
    expect(cut.map((m) => [m.ruleId, m.severity])).toEqual([['aloni-day/no-utc-day-cut', 2]]);
    const wait = await lint("import type { Page } from '@playwright/test';\nexport const f = async (p: Page) => { await p.waitForTimeout(1); };\n", 'app/tests/e2e/helpers/who.ts');
    expect(wait.map((m) => [m.ruleId, m.severity])).toEqual([['aloni-day/no-wait-for-timeout', 2]]);
  });
  it('eslint.clock.config.js: a bare Date.now() in a test is a warning; the fixed-clock helper is exempt', async () => {
    const w = await lint('export const n = Date.now();\n', 'app/tests/unit/zz-lp32-new.test.ts', 'eslint.clock.config.js');
    expect(w.map((m) => [m.ruleId, m.severity])).toEqual([['aloni-day/no-bare-now', 1]]);
    expect(await lint('export const n = Date.now();\n', 'app/tests/e2e/helpers/clock.ts', 'eslint.clock.config.js')).toEqual([]);
  });
  it('the baselines only name files that still exist and still have the use (a count never hides a fixed file)', async () => {
    const { readFileSync, existsSync } = await import('node:fs');
    for (const [file, n] of [...Object.entries(UTC_DAY_CUT), ...Object.entries(WAIT_FOR_TIMEOUT)] as Array<[string, number]>) {
      expect(existsSync(root + file), file).toBe(true);
      const text = readFileSync(root + file, 'utf8');
      const found = (text.match(/toISOString\(\)\s*\.(slice|substring)\(\s*0\s*,\s*10\s*\)|waitForTimeout\(/g) ?? []).length;
      expect(found, `${file}: baseline ${n} is higher than the real count`).toBeGreaterThanOrEqual(n);
    }
  });
});
