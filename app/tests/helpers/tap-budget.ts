// Task-budget ratchet (pe-3): what a farmer task costs (taps, typed characters, choices, scrolled pixels, screens) against a committed budget.
// A value may only go DOWN. A budget above its baseline needs a dated line in docs/DECISIONS.md that says «tap-budgets: <key> <old> → <new budget>» (key = «O2.taps», «W1.scrollPx» ...).
import { raiseRecorded } from './screen-budget';

import { isAmount, notAmount } from './amount';

export type Measured = Record<string, number>;
export type BrowserBudget = { baseline: Measured; budget: Measured };
export type BudgetFile = { viewport: string; scrollTolerance: number; browsers: Record<string, BrowserBudget> };

/** Counts (taps, chars, choices, screens) are exact; only the scrolled pixels get a tolerance (the two engines lay text out a little differently). */
export const limitOf = (key: string, budget: number, scrollTolerance: number): number => (key.endsWith('.scrollPx') ? Math.floor(budget * (1 + scrollTolerance)) : budget);

/** Every key that grew past its limit (or is missing from the budget / the run). Empty = within budget. */
export function overBudget(measured: Measured, budget: Measured, scrollTolerance: number): string[] {
  if (!isAmount(scrollTolerance)) return [notAmount('scrollTolerance', scrollTolerance)];
  const bad: string[] = [];
  for (const [key, limit] of Object.entries(budget)) {
    const value = measured[key];
    if (value === undefined) bad.push(`${key}: not measured (the task is gone; remove it from the budget in the same PR, it only ever goes down)`);
    else if (!isAmount(limit)) bad.push(notAmount(`${key} budget`, limit));
    else if (!isAmount(value)) bad.push(notAmount(`${key} measured`, value));
    else if (value > limitOf(key, limit, scrollTolerance)) bad.push(`${key}: ${value} is over the budget ${limit}`);
  }
  for (const key of Object.keys(measured)) if (budget[key] === undefined) bad.push(`${key}: measured ${measured[key]} but the budget has no entry`);
  return bad;
}

/** Keys whose budget was raised above the baseline without a «tap-budgets: <key> <old> → <budget>» record in DECISIONS.md. */
export function raisedWithoutDecision(file: BudgetFile, decisions: string): string[] {
  const bad: string[] = isAmount(file.scrollTolerance) ? [] : [notAmount('scrollTolerance', file.scrollTolerance)];
  for (const [browser, b] of Object.entries(file.browsers)) {
    for (const [key, limit] of Object.entries(b.budget)) {
      const base = b.baseline[key];
      if (base === undefined) bad.push(`${browser} ${key}: no baseline`);
      else if (!isAmount(base) || !isAmount(limit)) bad.push(notAmount(`${browser} ${key}`, isAmount(base) ? limit : base));
      else if (limit > base && !raiseRecorded(decisions, `tap-budgets: ${key}`, limit)) bad.push(`${browser} ${key}: budget ${limit} is above the baseline ${base} and DECISIONS.md has no «tap-budgets: ${key} <old> → ${limit}» record`);
    }
  }
  return bad;
}
