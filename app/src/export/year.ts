import type { Row } from '../db/schema';
import { dayOf } from '../summary/today';
import type { RegisterData } from './register';

// The register export by application year (tp-6). The year of a record is the ATHENS calendar year of the ORIGINAL spraying: a correction row follows the record it amends, so a 2027 correction of a
// 31 Dec 2026 23:30 spraying is in the 2026 file. Nothing is dropped or changed: a record whose date cannot be read has no year and is therefore in EVERY year's file (the existing «unreadable date» notes still apply).
// «All» (no year) is the default and returns the data untouched.

const rootOf = (spray: Row, byId: ReadonlyMap<string, Row>): Row => {
  let at = spray;
  for (let i = 0; i < byId.size; i++) {        // a chain can never be longer than the rows; the bound also stops a cycle
    const up = typeof at.amends_id === 'string' ? byId.get(at.amends_id) : undefined;
    if (!up) break;
    at = up;
  }
  return at;
};
const yearOfRow = (row: Row): string | undefined => /^\d{4}-/.test(dayOf(row.sprayed_at)) ? dayOf(row.sprayed_at).split('-')[0] : undefined;   // the year as text: 4 digits, compared as text, never turned into a number
const index = (sprays: readonly Row[]): Map<string, Row> => new Map(sprays.map((s) => [String(s.id), s]));

/** The year each record belongs to (the original record's Athens year); undefined when its date is unreadable. */
export const registerYearOf = (spray: Row, sprays: readonly Row[]): string | undefined => yearOfRow(rootOf(spray, index(sprays)));

/** The years that have records, oldest first: what the year picker offers. */
export function registerYears(sprays: readonly Row[]): string[] {
  const byId = index(sprays);
  return [...new Set(sprays.map((s) => yearOfRow(rootOf(s, byId))).filter((y): y is string => y !== undefined))].sort();
}

/** The same data with only the spray rows of that year (every row of a chain together); no year = the data itself. Links, products and the rest are left alone: only sprays decide what is listed. */
export function filterRegisterYear(d: RegisterData, year: string | undefined): RegisterData {
  if (year === undefined) return d;
  const byId = index(d.sprays);
  return { ...d, sprays: d.sprays.filter((s) => { const y = yearOfRow(rootOf(s, byId)); return y === undefined || y === year; }) };
}
