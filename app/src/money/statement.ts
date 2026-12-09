import { effective, validDay, type MoneyEntry } from './ledger';
import { athensDayOf } from '../orders/tomorrow';

// «Κατάσταση» (F5, ar-5a): what one customer took in a date range, day by day, and what is still open. Pure: the caller reads the rows (statement-load.ts).
// NOT an invoice. All amounts are WHOLE euro cents; nothing is rounded or divided into pieces. A price is known only from a counted sale row of the SAME customer,
// day, crop and crate count; a delivery without one is «unpriced» (`priced: false`, no `cents` at all): it is never 0, never a price from another day, and never summed.
// So the open balance is «at least openCents, and `unpricedLines` more lines have no price»: the unknown is carried next to the sum, not inside it.
// The balance covers ONLY the sales inside [from, to]: it carries no earlier balance, and a sale paid later still shows as it was on its own day. An older debt outside the range is not in `openCents`.
// A sale row is the bill and, when it is not marked `owed`, also the payment (same day). Cancelled rows and replaced rows do not count (`effective`).

/** One delivery of this customer. `when` is a calendar day (YYYY-MM-DD) or an instant; an instant is put on its ATHENS day (not the UTC day). */
export interface Delivery { when: string; crop: string; crates: number }
export interface StatementLine { day: string; crop: string; crates?: number; priced: boolean; unitCents?: number; cents?: number }
export interface Payment { day: string; cents: number }
export interface StatementInput { customer: string; from: string; to: string; deliveries: readonly Delivery[]; ledger: readonly MoneyEntry[] }
export interface StatementOk {
  ok: true; lines: StatementLine[]; payments: Payment[];
  /** sum of the lines that have a price (never counts an unpriced line as 0) */ knownCents: number; paidCents: number;
  /** known − paid: «at least this much», exact only when `unpricedLines` is 0 */ openCents: number;
  unpricedLines: number; unpricedCrates: number; /** deliveries whose time could not be read: left out, counted here */ skipped: number;
}
export type StatementResult = StatementOk | { ok: false; reason: 'range' };

const DAY = /^\d{4}-\d{2}-\d{2}$/;
const dayOf = (when: string): string | undefined => (DAY.test(when) ? (validDay(when) ? when : undefined) : athensDayOf(when));
const sum = (xs: readonly number[]): number => xs.reduce((a, b) => a + b, 0);
const present = (xs: ReadonlyArray<number | undefined>): number[] => xs.flatMap((x) => (x === undefined ? [] : [x]));

export function statement(input: StatementInput): StatementResult {
  const { customer, from, to } = input;
  if (!validDay(from) || !validDay(to) || from > to) return { ok: false, reason: 'range' };
  const inRange = (d: string): boolean => d >= from && d <= to;
  const sales = effective(input.ledger).filter((e) => e.dir === 'in' && e.category === 'sale' && e.customer === customer && inRange(e.day));
  const used = new Set<string>();
  const lines: StatementLine[] = [];
  let skipped = 0;
  for (const d of input.deliveries) {
    const day = dayOf(d.when);
    if (day === undefined) { skipped += 1; continue; }
    if (!inRange(day)) continue;
    const hit = sales.find((s) => !used.has(s.id) && s.day === day && s.crop === d.crop && s.crates === d.crates);
    if (hit === undefined) { lines.push({ day, crop: d.crop, crates: d.crates, priced: false }); continue; }
    used.add(hit.id);
    const line: StatementLine = { day, crop: d.crop, crates: d.crates, priced: true, cents: hit.cents };
    if (Number.isInteger(hit.cents / d.crates)) line.unitCents = hit.cents / d.crates;   // a total that does not split into whole cents per crate has no unit price (nothing is rounded)
    lines.push(line);
  }
  for (const s of sales) if (!used.has(s.id)) lines.push({ day: s.day, crop: s.crop ?? '', ...(s.crates !== undefined ? { crates: s.crates } : {}), priced: true, cents: s.cents });   // a sale nobody ordered is still in the book
  lines.sort((a, b) => `${a.day} ${a.crop}`.localeCompare(`${b.day} ${b.crop}`));
  const payments = sales.filter((s) => s.owed !== true).map((s) => ({ day: s.day, cents: s.cents })).sort((a, b) => a.day.localeCompare(b.day));
  const knownCents = sum(present(lines.map((l) => l.cents)));   // an unpriced line has NO cents: it adds nothing here and is counted below
  const unpriced = lines.filter((l) => !l.priced);
  const paidCents = sum(payments.map((p) => p.cents));
  return { ok: true, lines, payments, knownCents, paidCents, openCents: knownCents - paidCents, unpricedLines: unpriced.length, unpricedCrates: sum(present(unpriced.map((l) => l.crates))), skipped };
}
