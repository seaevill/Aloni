// The base-revision guard of the two budget ratchets (bakim-sb2). The head-only checks compare a budget with the baseline in the SAME file, so a PR that raises
// both was never asked for a record. Here the committed values are compared with the ones on the base revision (the branch the PR goes into): a baseline,
// a budget or a tolerance that is higher than there needs «<prefix>: <key> <old> → <new>» in a DECISIONS.md line that the base does not have.
// Whatever is here must be a finite number of 0 or more, and a tolerance that the base has cannot be deleted; no record allows either (bakim-sb3).
import { execFileSync } from 'node:child_process';
import { isAmount, notAmount } from './amount';

export type Browsers = Record<string, { baseline: Record<string, number>; budget: Record<string, number> }>;
export type Ratchet = { browsers: Browsers; tolerance?: number; scrollTolerance?: number };

/** Do the records lead from `old` to `next`? Several upward steps count (a local base may be a few merges behind). */
function recorded(added: string, label: string, old: number, next: number): boolean {
  const name = label.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const steps = [...added.matchAll(new RegExp(`${name} (?:raised )?(\\d+(?:\\.\\d+)?) → (\\d+(?:\\.\\d+)?)(?!\\d|[.,]\\d)`, 'g'))].map(([, a, b]) => [Number(a), Number(b)] as const);
  const reached = new Set([old]);
  for (const [a, b] of [...steps].sort((x, y) => x[0] - y[0])) if (b > a && reached.has(a)) reached.add(b);
  return reached.has(next);
}

export function loosenedWithoutRecord(prefix: string, base: Ratchet, head: Ratchet, baseDecisions: string, headDecisions: string): string[] {
  const known = new Set(baseDecisions.split('\n'));
  const added = headDecisions.split('\n').filter((line) => !known.has(line)).join('\n');
  const bad: string[] = [];
  const need = (where: string, key: string, old: number | undefined, next: number | undefined) => {
    if (next !== undefined && !isAmount(next)) { bad.push(notAmount(where, next)); return; }
    if (old === undefined || next === undefined || next <= old || recorded(added, `${prefix}: ${key}`, old, next)) return;
    bad.push(`${where} went up ${old} → ${next}: add a new DECISIONS.md line with «${prefix}: ${key} ${old} → ${next}»`);
  };
  for (const name of ['tolerance', 'scrollTolerance'] as const) {
    if (base[name] !== undefined && head[name] === undefined) bad.push(`${name} was deleted (it is ${base[name]} on the base): put it back`);
    else need(name, name, base[name], head[name]);
  }
  for (const [browser, b] of Object.entries(head.browsers)) {
    for (const field of ['baseline', 'budget'] as const) {
      for (const [key, next] of Object.entries(b[field])) need(`${browser} ${field} ${key}`, key, base.browsers[browser]?.[field][key], next);
    }
  }
  return bad;
}

const git = (cwd: string, ...args: string[]): string => execFileSync('git', args, { cwd, stdio: 'pipe', encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });

/**
 * The revision to compare with. BUDGET_BASE wins. In GitHub Actions it is HEAD^1 (on a PR the merge commit's first parent is the target branch; on main the
 * previous commit) and a checkout that cannot show it is an ERROR, never a skip. Locally it is the merge base with origin/main; a shallow clone is skipped
 * (its history cannot be trusted), CI is the gate.
 */
export function baseRevision(cwd: string, env: Record<string, string | undefined>): { ref: string } | { skip: string } {
  const commit = (rev: string) => git(cwd, 'rev-parse', '--verify', `${rev}^{commit}`).trim();
  if (env.BUDGET_BASE) return { ref: commit(env.BUDGET_BASE) };
  if (env.GITHUB_ACTIONS === 'true') {
    try { return { ref: commit('HEAD^1') }; } catch { throw new Error('budget guard: HEAD^1 is not in this checkout; the CI job that runs the unit tests needs fetch-depth: 2 or more'); }
  }
  try {
    if (git(cwd, 'rev-parse', '--is-shallow-repository').trim() === 'true') return { skip: 'shallow clone: CI checks the budgets against the base' };
    return { ref: git(cwd, 'merge-base', 'HEAD', 'origin/main').trim() };
  } catch { return { skip: 'no git history or no origin/main: CI checks the budgets against the base' }; }
}

/** The file on that revision; null when it does not exist there. */
export function readAt(cwd: string, ref: string, path: string): string | null {
  return git(cwd, 'ls-tree', '--name-only', ref, '--', path).trim() ? git(cwd, 'show', `${ref}:${path}`) : null;
}
