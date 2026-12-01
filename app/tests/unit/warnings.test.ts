import { describe, expect, it } from 'vitest';
import { backupRowShown, backupStale, storageWarnings } from '../../src/backup/warnings';

const DAY = 86_400_000;
const now = Date.parse('2026-11-20T12:00:00Z');

describe('backupStale: warn when there is data and no backup newer than 7 days', () => {
  it('nothing to lose = no warning', () => expect(backupStale(undefined, now, false)).toBe(false));
  it('never backed up = warn', () => expect(backupStale(undefined, now, true)).toBe(true));
  it('6 days = fine, 8 days = warn, exactly 7 days = fine', () => {
    expect(backupStale(new Date(now - 6 * DAY).toISOString(), now, true)).toBe(false);
    expect(backupStale(new Date(now - 7 * DAY).toISOString(), now, true)).toBe(false);
    expect(backupStale(new Date(now - 8 * DAY).toISOString(), now, true)).toBe(true);
  });
  it('an unreadable date counts as stale, never as fresh', () => expect(backupStale('garbage', now, true)).toBe(true));
});

describe('storageWarnings', () => {
  it('iPhone in Safari (not on the Home Screen) is warned; on the Home Screen it is not', () => {
    expect(storageWarnings({ ios: true, standalone: false, persisted: true })).toEqual(['warn.homescreen']);
    expect(storageWarnings({ ios: true, standalone: true, persisted: true })).toEqual([]);
  });
  it('refused persistent storage is warned about, an unknown answer is not', () => {
    expect(storageWarnings({ ios: false, standalone: false, persisted: false })).toEqual(['warn.persist']);
    expect(storageWarnings({ ios: false, standalone: false, persisted: undefined })).toEqual([]);
  });
});

// tp-2: the backup-age row on Σήμερα. Real farm with records and a missing/old backup = row; Demo = never.
describe('backupRowShown: one row for the real farm only', () => {
  const old = new Date(now - 8 * DAY).toISOString();
  const fresh = new Date(now - DAY).toISOString();
  const base = { demo: false, hasRecords: true, pending: 0, last: undefined as string | undefined, now };
  it('records and no backup ever = row', () => expect(backupRowShown(base)).toBe(true));
  it('records and a backup 8 days old = row', () => expect(backupRowShown({ ...base, last: old })).toBe(true));
  it('a backup made since = no row', () => expect(backupRowShown({ ...base, last: fresh })).toBe(false));
  it('an empty real farm = no row', () => expect(backupRowShown({ ...base, hasRecords: false })).toBe(false));
  it('unsent changes alone count as something to lose', () => expect(backupRowShown({ ...base, hasRecords: false, pending: 2 })).toBe(true));
  it('escape attempt: the Demo farm never shows it, however old or empty the backup is', () => {
    expect(backupRowShown({ ...base, demo: true })).toBe(false);
    expect(backupRowShown({ ...base, demo: true, last: old, pending: 5 })).toBe(false);
  });
});
