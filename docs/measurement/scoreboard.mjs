#!/usr/bin/env node
// op-8: prints the AUTOMATABLE part of the success scoreboard (taps, scroll, first-screen contract, ui-scan checks) as Markdown, to paste into a daily summary.
// Usage (from the repo root, Node 18+, no dependencies):  node docs/measurement/scoreboard.mjs [path/to/ui-scan.md]
// It only reads committed fixtures and one ui-scan table; it measures nothing and invents nothing. Task time, correct-record rate and workload are NOT here (they need a person: docs/measurement/SCOREBOARD.md).
import { existsSync, readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';

const read = (p) => JSON.parse(readFileSync(p, 'utf8'));
const budgets = read('app/tests/fixtures/tap-budgets.json');
const first = read('app/tests/fixtures/first-screen.json');
const sha = (() => { try { return execFileSync('git', ['rev-parse', '--short', 'HEAD'], { encoding: 'utf8' }).trim(); } catch { return 'unknown'; } })();
const out = [];

// 1. pe-3 task budgets: today's baseline = the committed fixture (Chromium and WebKit are measured separately in CI; the Chromium column is the one in the docs).
const JOBS = [['O2', 'Owner: order gap per crop and client'], ['O4', 'Owner: record a harvest (12 crates)'], ['O5-note', 'Owner: note for tomorrow (stands in for «assign work»)'], ['O7', 'Owner: add a customer order'], ['O8', 'Owner 07:00: mark one load loaded'], ['W1', 'Worker: mark a job done'], ['W2', 'Worker: record a harvest (12 crates)']];
out.push(`## Taps and scroll per key job (${budgets.viewport}, season Demo, fixed clock; source app/tests/fixtures/tap-budgets.json @ ${sha})`, '');
out.push('| Job | Taps | Typed chars | Choices | Scroll px (Chromium / WebKit) | Screens | Label |', '|---|---|---|---|---|---|---|');
for (const [id, name] of JOBS) {
  const c = budgets.browsers.chromium?.baseline ?? {}; const w = budgets.browsers.webkit?.baseline ?? {};
  const v = (k) => (c[`${id}.${k}`] ?? '?');
  out.push(`| ${id} ${name} | ${v('taps')} | ${v('chars')} | ${v('choices')} | ${v('scrollPx')} / ${w[`${id}.scrollPx`] ?? '?'} | ${v('screens')} | KANIT (committed budget) |`);
}
out.push('', 'Task time in seconds is NOT in this table: automation speed says nothing about a person (UNKNOWN until Bora times it, docs/measurement/OLCUM.md).', '');

// 2. dv-29 first-screen contract: the committed list of what is NOT yet inside the first screen of Σήμερα (it may only shrink).
const bySubject = {}; for (const k of first.known) { const s = k.split('.')[3]; bySubject[s] = (bySubject[s] ?? 0) + 1; }
const cases = 3 * first.viewports.length * 3;   // 3 clocks x widths x 3 languages
out.push(`## First screen of Σήμερα: known violations (${first.known.length} of ${cases * 6} checks; ${first.viewports.join('/')} px, 3 clocks, el/tr/en; source app/tests/fixtures/first-screen.json)`, '');
out.push('| Subject | Cases below the first screen (of ' + cases + ') | Label |', '|---|---|---|');
for (const s of ['rei', 'unknown-wait', 'held-count', 'first-cut', 'order-gap', 'first-job']) out.push(`| ${s} | ${bySubject[s] ?? 0} | KANIT (committed list) |`);
out.push('');

// 3. ui-scan table (latest local run, or the committed worker rows if no local run exists).
const arg = process.argv[2];
const src = [arg, 'app/ui-scan.md', 'docs/measurement/op-5/ui-scan-worker-rows.md'].find((p) => p && existsSync(p));
if (src) {
  const rows = readFileSync(src, 'utf8').split('\n').filter((l) => l.startsWith('|') && !/^\|[-| ]+\|$/.test(l) && !l.includes('Overflow |'));
  const cell = (l) => l.split('|').slice(1, -1).map((s) => s.trim());
  const num = (s) => Number.parseInt(s, 10) || 0;
  const bad = rows.map(cell).filter((c) => c[2] !== 'no' || num(c[3]) > 0 || num(c[4]) > 0 || num(c[5]) > 0);
  out.push(`## ui-scan checks (${src}): ${rows.length} screen x width rows, ${bad.length} with overflow, targets <44 px, small text or axe serious/critical`, '');
  out.push('| Screen | px | Overflow | Targets <44 px | Small text | axe serious/critical | Page height |', '|---|---|---|---|---|---|---|');
  for (const l of rows) out.push(l);
  out.push('', bad.length ? `Rows with a problem: ${bad.map((c) => `${c[0]} ${c[1]}px`).join(', ')}` : 'No row has a problem.', '');
} else out.push('## ui-scan checks', '', 'No ui-scan table found. Run `cd app && npm run ui-scan` (writes app/ui-scan.md) or pass a path.', '');

console.log(out.join('\n'));
