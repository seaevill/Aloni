// lp-32: three small rules that keep known bug classes out (see CODING_STANDARDS.md "Lint net").
//  aloni/no-utc-day-cut    toISOString().slice(0, 10) cuts the UTC day; the app's day is the Europe/Athens day.
//  aloni/no-wait-for-timeout  page.waitForTimeout(...) is a fixed sleep: wait for a state, not for time.
//  aloni/no-bare-now       Date.now() / new Date() with no argument in a test: freeze or pass the clock (warning only).
// `// eslint-disable` is ignored in this repo (noInlineConfig), so the violations that existed when a rule was added are a per-file COUNT
// (option `baseline`, from eslint/day-and-wait-baseline.js): that many uses are tolerated in that file, any extra one is reported. A baseline only ever goes DOWN.
import { relative } from 'node:path';

const nameOf = (m) => (m.computed ? (m.property.type === 'Literal' ? String(m.property.value) : undefined) : m.property.name);
const callee = (n) => (n.callee.type === 'MemberExpression' ? n.callee : undefined);

// Reports every match beyond the file's baseline count (matches are in source order).
function counted(context, baseline, messageId) {
  const file = relative(context.cwd, context.filename).replaceAll('\\', '/');
  const allowed = baseline[file] ?? 0;
  const hits = [];
  return { hit: (node) => hits.push(node), done: () => hits.slice(allowed).forEach((node) => context.report({ node, messageId })) };
}
const schema = [{ type: 'object', properties: { baseline: { type: 'object', additionalProperties: { type: 'integer', minimum: 0 } } }, additionalProperties: false }];

export const noUtcDayCut = {
  meta: { type: 'problem', schema, messages: { cut: '[L01] toISOString().slice(0, 10) cuts the UTC day, which is the day BEFORE between 00:00 and 02:00/03:00 Athens time. Use athensDayOfInstant() (src/spray/time.ts) or athensToday() (src/plantings/planting.ts). Calendar arithmetic on a YYYY-MM-DD at 12:00Z is the only fine use: keep it in one helper, not a new cut.' } },
  create(context) {
    const c = counted(context, context.options[0]?.baseline ?? {}, 'cut');
    return {
      CallExpression(node) {
        const m = callee(node);
        if (!m || !/^(slice|substring|substr)$/.test(nameOf(m) ?? '')) return;
        const [a, b] = node.arguments;
        if (a?.type !== 'Literal' || a.value !== 0 || b?.type !== 'Literal' || b.value !== 10 || node.arguments.length !== 2) return;
        const inner = m.object.type === 'ChainExpression' ? m.object.expression : m.object;
        const iso = inner.type === 'CallExpression' ? callee(inner) : undefined;
        if (iso && nameOf(iso) === 'toISOString') c.hit(node);
      },
      'Program:exit': c.done,
    };
  },
};

export const noWaitForTimeout = {
  meta: { type: 'problem', schema, messages: { wait: '[L02] waitForTimeout is a fixed sleep: it is flaky when slow and wasteful when fast. Wait for the state (expect(...).toBeVisible(), expect.poll, page.waitForFunction, a settle helper in app/tests/e2e/helpers).' } },
  create(context) {
    const c = counted(context, context.options[0]?.baseline ?? {}, 'wait');
    return {
      CallExpression(node) {
        const m = callee(node);
        if (m && nameOf(m) === 'waitForTimeout') c.hit(node);
      },
      'Program:exit': c.done,
    };
  },
};

export const noBareNow = {
  meta: { type: 'suggestion', schema: [], messages: { now: '[L03] Date.now() / new Date() with no argument reads the real clock: a test that passes today can fail on another date (month list, year end, 00:00-03:00 Athens). Freeze the clock (page.clock / vi.setSystemTime, helpers/clock.ts) or pass a fixed date.' } },
  create(context) {
    return {
      NewExpression(node) {
        if (node.callee.type === 'Identifier' && node.callee.name === 'Date' && node.arguments.length === 0) context.report({ node, messageId: 'now' });
      },
      CallExpression(node) {
        const m = callee(node);
        if (m && m.object.type === 'Identifier' && m.object.name === 'Date' && nameOf(m) === 'now') context.report({ node, messageId: 'now' });
      },
    };
  },
};

export default { rules: { 'no-utc-day-cut': noUtcDayCut, 'no-wait-for-timeout': noWaitForTimeout, 'no-bare-now': noBareNow } };
