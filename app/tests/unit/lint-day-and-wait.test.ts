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
  // Cheap on purpose: the REAL config objects are used, but only the blocks that carry an aloni-day rule (plus the plugin) and a plain parser,
  // so no project is loaded (no type-aware parsing) and each snippet is linted in memory.
  const lint = async (config: unknown[], code: string, file: string, ignore = false) => {
    const [res] = await new ESLint({ cwd: root, ignore, overrideConfigFile: true, overrideConfig: config as never }).lintText(code, { filePath: file });
    return res.messages.filter((m) => m.ruleId !== null).map((m) => [m.ruleId, m.severity]); // an ignored file only gives a «file ignored» notice
  };
  const real = async () => {
    const all = (await import('../../../eslint.config.js')).default as Array<{ plugins?: Record<string, unknown>; rules?: Record<string, unknown>; linterOptions?: unknown }>;
    const plugin = all.find((b) => b.plugins?.['aloni-day'])?.plugins?.['aloni-day'];
    const rulesBlocks = all.filter((b) => Object.keys(b.rules ?? {}).some((r) => r.startsWith('aloni-day/')));
    const inline = all.find((b) => 'linterOptions' in b);
    return [{ languageOptions: { parser: tseslint.parser }, plugins: { 'aloni-day': plugin } }, inline, ...rulesBlocks];
  };
  it('eslint.config.js: a new day cut in app/src and a new waitForTimeout in e2e are errors (severity 2)', async () => {
    const cfg = await real();
    expect(await lint(cfg, 'export const d = (x: number): string => new Date(x).toISOString().slice(0, 10);\n', 'app/src/zz-lp32-new.ts')).toEqual([['aloni-day/no-utc-day-cut', 2]]);
    expect(await lint(cfg, 'export const f = async (p: { waitForTimeout(n: number): Promise<void> }) => { await p.waitForTimeout(1); };\n', 'app/tests/e2e/zz-lp32-new.spec.ts')).toEqual([['aloni-day/no-wait-for-timeout', 2]]);
    expect(await lint(cfg, 'export const n = new Date(0).toISOString().slice(0, 10);\n', 'app/tests/e2e/zz-lp32-new.spec.ts')).toEqual([]); // the day-cut rule is for app/src only
  });
  it('a disable comment cannot silence any of the three rules (noInlineConfig is on in both configs)', async () => {
    const cfg = await real();
    const clock = (await import('../../../eslint.clock.config.js')).default as unknown[];
    expect(await lint(cfg, '/* eslint-disable aloni-day/no-utc-day-cut */\nexport const d = new Date(0).toISOString().slice(0, 10);\n', 'app/src/zz-lp32-new.ts')).toEqual([['aloni-day/no-utc-day-cut', 2]]);
    expect(await lint(cfg, 'export const f = async (p: { waitForTimeout(n: number): Promise<void> }) => {\n  // eslint-disable-next-line aloni-day/no-wait-for-timeout\n  await p.waitForTimeout(1);\n};\n', 'app/tests/e2e/zz-lp32-new.spec.ts')).toEqual([['aloni-day/no-wait-for-timeout', 2]]);
    expect(await lint(clock, '/* eslint-disable aloni-day/no-bare-now */\nexport const n = Date.now();\n', 'app/tests/unit/zz-lp32-new.test.ts', true)).toEqual([['aloni-day/no-bare-now', 1]]);
    expect(await lint(clock, 'export const n = Date.now(); // eslint-disable-line aloni-day/no-bare-now\n', 'app/tests/unit/zz-lp32-new.test.ts', true)).toEqual([['aloni-day/no-bare-now', 1]]);
  });
  it('eslint.clock.config.js: a bare Date.now() in a test is a warning (severity 1); the fixed-clock helper is exempt', async () => {
    const cfg = (await import('../../../eslint.clock.config.js')).default as unknown[];
    expect(await lint(cfg, 'export const n = Date.now();\n', 'app/tests/unit/zz-lp32-new.test.ts', true)).toEqual([['aloni-day/no-bare-now', 1]]);
    expect(await lint(cfg, 'export const n = Date.now();\n', 'app/tests/e2e/helpers/clock.ts', true)).toEqual([]);
  });
  it('each baseline equals what the rule itself finds in the file at zero tolerance (comments and strings do not count; a stale, too high allowance fails: lower it)', async () => {
    const { readFileSync } = await import('node:fs');
    const found = async (rule: string, baseline: Record<string, number>) => {
      const eslint = new ESLint({ cwd: root, ignore: false, overrideConfigFile: true, overrideConfig: [{ files: ['**/*.{ts,tsx}'], languageOptions: { parser: tseslint.parser }, plugins: { d: dayAndWait }, rules: { [`d/${rule}`]: 'error' } }] as never });
      const out: Record<string, number> = {};
      for (const f of Object.keys(baseline)) out[f] = (await eslint.lintText(readFileSync(root + f, 'utf8'), { filePath: f }))[0].messages.length;
      return out;
    };
    expect(await found('no-utc-day-cut', UTC_DAY_CUT)).toEqual(UTC_DAY_CUT);
    expect(await found('no-wait-for-timeout', WAIT_FOR_TIMEOUT)).toEqual(WAIT_FOR_TIMEOUT);
  });
  it('the baseline test is not fooled by a commented-out violation (the rule sees no AST match)', async () => {
    const [res] = await new ESLint({ cwd: root, ignore: false, overrideConfigFile: true, overrideConfig: [{ files: ['**/*.ts'], languageOptions: { parser: tseslint.parser }, plugins: { d: dayAndWait }, rules: { 'd/no-utc-day-cut': 'error' } }] as never })
      .lintText('// const a = new Date(x).toISOString().slice(0, 10);\nconst s = "new Date(x).toISOString().slice(0, 10)";\n', { filePath: 'app/src/zz.ts' });
    expect(res.messages).toEqual([]);
  });
});
