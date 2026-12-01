import type { Row } from '../db/schema';

/** The worker's «Έχουν γίνει» list: newest first (dt-8, finding 66). A row without a readable time goes last, in its old order. */
export function newestFirst(rows: readonly Row[]): Row[] {
  const at = (r: Row): string => (typeof r.done_at === 'string' && !Number.isNaN(Date.parse(r.done_at)) ? r.done_at : '');
  return rows.map((r, i) => ({ r, i })).sort((a, b) => (at(a.r) === at(b.r) ? a.i - b.i : at(a.r) === '' ? 1 : at(b.r) === '' ? -1 : Date.parse(at(b.r)) - Date.parse(at(a.r)))).map((x) => x.r);
}
