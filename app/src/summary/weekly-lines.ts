import type { Row } from '../db/schema';
import { formatDateTime } from '../i18n';

// lp-14: the sprays of the weekly report, oldest first by the real instant (so Athens time order), and every line names its day (the day-less «10:00» form is for the «today» cards only).
const ms = (r: Row): number => Date.parse(String(r.sprayed_at));
/** Oldest first; a row whose time cannot be read goes last and is not given a time. */
export function inTimeOrder(rows: readonly Row[]): Row[] {
  const ok = rows.filter((r) => !Number.isNaN(ms(r)));
  return [...ok.sort((a, b) => (ms(a) === ms(b) ? String(a.id).localeCompare(String(b.id)) : ms(a) - ms(b))), ...rows.filter((r) => Number.isNaN(ms(r)))];
}
/** «Πεμ 10 Δεκ, 10:00»: the date is always written, also for today (the epoch is «now», so no day counts as today). */
export const withDay = (iso: string): string => formatDateTime(iso, new Date(0));
