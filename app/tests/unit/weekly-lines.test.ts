import { expect, it } from 'vitest';
import type { Row } from '../../src/db/schema';
import { inTimeOrder, withDay } from '../../src/summary/weekly-lines';
import { formatDateTime, lang } from '../../src/i18n';

const spray = (id: string, sprayed_at: string): Row => ({ id, sprayed_at }) as unknown as Row;

it('sprays come oldest first by the real instant, not in the order they were stored', () => {
  const rows = [spray('a', '2026-12-12T09:00:00Z'), spray('b', '2026-12-11T09:00:00Z'), spray('c', '2026-12-13T02:59:00Z'), spray('d', '2026-12-09T09:00:00Z'), spray('e', '2026-12-10T09:00:00Z')];
  expect(inTimeOrder(rows).map((r) => r.id)).toEqual(['d', 'e', 'b', 'a', 'c']);
  expect(rows.map((r) => r.id)).toEqual(['a', 'b', 'c', 'd', 'e']);       // the input is not touched
});

it('an offset time sorts by the instant, and a tie falls back to the id (stable)', () => {
  const rows = [spray('z', '2026-12-10T12:00:00+02:00'), spray('y', '2026-12-10T09:00:00Z'), spray('x', '2026-12-10T08:59:00Z')];
  expect(inTimeOrder(rows).map((r) => r.id)).toEqual(['x', 'y', 'z']);
});

it('escape attempt: a spray made today still names its day (the plain formatter drops it)', () => {
  lang.value = 'el';
  const now = new Date();
  const iso = now.toISOString();
  expect(formatDateTime(iso, now)).toMatch(/^\d\d:\d\d$/);              // today's card form: time only
  expect(withDay(iso)).toMatch(/\d{1,2}\u00A0.+, \d\d:\d\d$/);          // the weekly report: «Πεμ 10 Δεκ, 10:00»
});

it('the day is the Athens day (22:30 UTC is already the next day in Athens)', () => {
  lang.value = 'el';
  expect(withDay('2026-12-10T22:30:00Z')).toBe('Παρ\u00A011\u00A0Δεκ, 00:30');
});

it('a spray whose time cannot be read goes last and is not given a time', () => {
  const rows = [spray('bad', 'nope'), spray('b', '2026-12-11T09:00:00Z'), spray('a', '2026-12-10T09:00:00Z')];
  expect(inTimeOrder(rows).map((r) => r.id)).toEqual(['a', 'b', 'bad']);
});
