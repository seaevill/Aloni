// First-screen contract (dv-29): on Σήμερα the things that keep the farmer safe or on schedule must be inside the first screen, above the tab bar.
// Today some are not; those are the «known violations» in tests/fixtures/first-screen.json. The list may only SHRINK: a new violation is red, a fixed one must be removed from the list (so it cannot come back),
// and a key added to `known` that is not in `baseline` needs a dated line in docs/DECISIONS.md that names it as «first-screen: <key>».
export type FirstScreenFile = { viewports: number[]; baseline: string[]; known: string[] };

/** The subjects of the contract: a name and the test ids of the elements it covers (ALL of them must be in view). */
export const SUBJECTS: Record<string, string> = {
  'rei': 'rei-line',                 // every «re-entry until» line
  'unknown-wait': 'urgent',          // the unknown-wait (or next-wait) line
  'held-count': 'today-held',        // the «N φυτεύσεις σε αναμονή ή με άγνωστη αναμονή» row
  'cut-card': 'cut-head',             // the «Κοπή σήμερα» card with the free number (rk-1 4c-2: the rows are behind «Λίστα κοπής»)
  'order-gap': 'loads-line',         // the line that says what the orders miss
  'first-job': 'job-planned',        // the first overdue or today job card
};

export const violationKey = (clock: string, width: number, lang: string, subject: string): string => `${clock}.${width}.${lang}.${subject}`;

/** Violations that are not on the known list (new ones: red) and known ones that no longer happen (remove them from the list). */
export function compare(measured: string[], known: string[], scope: (key: string) => boolean): { fresh: string[]; fixed: string[] } {
  const m = new Set(measured);
  return { fresh: measured.filter((k) => !known.includes(k)), fixed: known.filter((k) => scope(k) && !m.has(k)) };
}

/** Keys on `known` that are not in the baseline and have no «first-screen: <key>» line in DECISIONS.md, plus keys listed twice. */
export function grownWithoutDecision(file: FirstScreenFile, decisions: string): string[] {
  const bad = file.known.filter((k) => !file.baseline.includes(k) && !decisions.includes(`first-screen: ${k}`)).map((k) => `${k}: on the known list, not in the baseline, and DECISIONS.md has no «first-screen: ${k}» line`);
  for (const [name, list] of Object.entries({ baseline: file.baseline, known: file.known })) if (new Set(list).size !== list.length) bad.push(`${name} lists a key twice`);
  return bad;
}
