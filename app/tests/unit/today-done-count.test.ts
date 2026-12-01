import { describe, expect, it } from 'vitest';
import { jobsWithoutRecord } from '../../src/summary/today';
import type { Row } from '../../src/db/schema';

// hata-56: one spray done = one row. The closed job and its spray record are the same event; a job with no record of its own, and a record of another job, stay.
const today = '2026-11-20';
const job = (id: string): Row => ({ id, farm_id: 'f', status: 'done', done_at: '2026-11-20T07:00:00Z' });
const spray = (id: string, job_id: string, extra: Record<string, unknown> = {}): Row => ({ id, farm_id: 'f', job_id, sprayed_at: '2026-11-20T07:00:00Z', ...extra });
const harvest = (id: string, job_id: string, extra: Record<string, unknown> = {}): Row => ({ id, farm_id: 'f', job_id, harvested_at: '2026-11-20T07:00:00Z', ...extra });
const ids = (rows: Row[]): string[] => rows.map((r) => String(r.id));

describe('jobsWithoutRecord', () => {
  it('a done job that has today\'s spray record is the same event: only the record is listed', () => {
    expect(ids(jobsWithoutRecord([job('j1')], [spray('s1', 'j1')], [], today))).toEqual([]);
  });
  it('the same holds for a harvest record', () => {
    expect(ids(jobsWithoutRecord([job('j1')], [], [harvest('h1', 'j1')], today))).toEqual([]);
  });
  it('a job with no record, and a job whose record is of ANOTHER job, are kept (a spray and a harvest are two things)', () => {
    expect(ids(jobsWithoutRecord([job('j1'), job('j2'), job('j3')], [spray('s1', 'j1')], [harvest('h9', 'jx')], today))).toEqual(['j2', 'j3']);
  });
  it('a record of another day or a removed harvest does not hide the job', () => {
    expect(ids(jobsWithoutRecord([job('j1'), job('j2')], [spray('s1', 'j1', { sprayed_at: '2026-11-19T07:00:00Z' })], [harvest('h1', 'j2', { deleted_at: '2026-11-20T08:00:00Z' })], today))).toEqual(['j1', 'j2']);
  });
});
