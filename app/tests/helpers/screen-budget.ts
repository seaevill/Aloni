// Screen-height ratchet (dv-1): the page height and the top of every named section, per screen, per browser, against a committed budget.
// A value may only go DOWN. A budget above its baseline needs a dated line in docs/DECISIONS.md that names the key as «screen-heights: <key>».
export type Measured = Record<string, number>;
export type BrowserBudget = { baseline: Measured; budget: Measured };
export type BudgetFile = { viewport: string; tolerance: number; browsers: Record<string, BrowserBudget> };

/** Every key that grew by more than the tolerance (or is missing from the budget / the page). Empty = within budget. */
export function overBudget(measured: Measured, budget: Measured, tolerance: number): string[] {
  const bad: string[] = [];
  for (const [key, limit] of Object.entries(budget)) {
    const value = measured[key];
    if (value === undefined) bad.push(`${key}: not measured (the section is gone; remove it from the budget in the same PR, it only ever goes down)`);
    else if (value > limit * (1 + tolerance)) bad.push(`${key}: ${value} px is more than ${Math.round(tolerance * 100)} % over the budget ${limit} px`);
  }
  for (const key of Object.keys(measured)) if (budget[key] === undefined) bad.push(`${key}: measured ${measured[key]} px but the budget has no entry`);
  return bad;
}

/** Keys whose budget was raised above the baseline without a «screen-heights: <key>» line in DECISIONS.md. */
export function raisedWithoutDecision(file: BudgetFile, decisions: string): string[] {
  const bad: string[] = [];
  for (const [browser, b] of Object.entries(file.browsers)) {
    for (const [key, limit] of Object.entries(b.budget)) {
      const base = b.baseline[key];
      if (base === undefined) bad.push(`${browser} ${key}: no baseline`);
      else if (limit > base && !decisions.includes(`screen-heights: ${key}`)) bad.push(`${browser} ${key}: budget ${limit} is above the baseline ${base} and DECISIONS.md has no «screen-heights: ${key}» line`);
    }
  }
  return bad;
}
