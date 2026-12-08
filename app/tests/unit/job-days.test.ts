import { describe, expect, it } from 'vitest';
import { chipOf, jobDays } from '../../src/spray/job-days';

// dv-25: the three date chips of the job form. The day is the ATHENS calendar day, never the phone's or UTC's.
describe('jobDays', () => {
  it('gives today, tomorrow and the day after for an ordinary day', () => {
    expect(jobDays(new Date('2026-11-20T10:30:00Z'))).toEqual({ today: '2026-11-20', tomorrow: '2026-11-21', after: '2026-11-22' });
  });
  it('winter midnight: 22:30 UTC is already 00:30 the next Athens day', () => {
    expect(jobDays(new Date('2026-11-20T22:30:00Z'))).toEqual({ today: '2026-11-21', tomorrow: '2026-11-22', after: '2026-11-23' });
    expect(jobDays(new Date('2026-11-20T21:59:00Z'))?.today).toBe('2026-11-20');   // 23:59 in Athens: still the 20th
  });
  it('summer midnight: 21:30 UTC is already 00:30 the next Athens day', () => {
    expect(jobDays(new Date('2026-07-10T21:30:00Z'))).toEqual({ today: '2026-07-11', tomorrow: '2026-07-12', after: '2026-07-13' });
    expect(jobDays(new Date('2026-07-10T20:59:00Z'))?.today).toBe('2026-07-10');
  });
  it('the spring clock change (2026-03-29, a 23-hour day): tomorrow and the day after are calendar days, not +24 h', () => {
    expect(jobDays(new Date('2026-03-28T10:00:00Z'))).toEqual({ today: '2026-03-28', tomorrow: '2026-03-29', after: '2026-03-30' });
    expect(jobDays(new Date('2026-03-28T21:30:00Z'))).toEqual({ today: '2026-03-28', tomorrow: '2026-03-29', after: '2026-03-30' });   // 23:30 Athens on the 28th
    expect(jobDays(new Date('2026-03-28T22:30:00Z'))).toEqual({ today: '2026-03-29', tomorrow: '2026-03-30', after: '2026-03-31' });   // 00:30 Athens on the 29th
    expect(jobDays(new Date('2026-03-29T20:30:00Z'))).toEqual({ today: '2026-03-29', tomorrow: '2026-03-30', after: '2026-03-31' });   // 23:30 on the 29th
  });
  it('the autumn clock change (2026-10-25, a 25-hour day)', () => {
    expect(jobDays(new Date('2026-10-24T10:00:00Z'))).toEqual({ today: '2026-10-24', tomorrow: '2026-10-25', after: '2026-10-26' });
    expect(jobDays(new Date('2026-10-24T21:30:00Z'))).toEqual({ today: '2026-10-25', tomorrow: '2026-10-26', after: '2026-10-27' });
    expect(jobDays(new Date('2026-10-25T21:30:00Z'))).toEqual({ today: '2026-10-25', tomorrow: '2026-10-26', after: '2026-10-27' });   // 23:30 on the 25th (25-hour day)
    expect(jobDays(new Date('2026-10-25T22:30:00Z'))).toEqual({ today: '2026-10-26', tomorrow: '2026-10-27', after: '2026-10-28' });
  });
  it('month and year ends', () => {
    expect(jobDays(new Date('2026-12-30T10:00:00Z'))).toEqual({ today: '2026-12-30', tomorrow: '2026-12-31', after: '2027-01-01' });
    expect(jobDays(new Date('2028-02-28T10:00:00Z'))?.after).toBe('2028-03-01');   // 2028 is a leap year: 29 Feb is tomorrow
  });
  it('an unreadable clock gives no chips (the form then shows the date picker, never a guessed day)', () => {
    expect(jobDays(new Date('nonsense'))).toBeUndefined();
  });
});

describe('chipOf', () => {
  const d = { today: '2026-11-20', tomorrow: '2026-11-21', after: '2026-11-22' };
  it('names the chip a day belongs to; anything else (or no chips) is «other»', () => {
    expect(chipOf('2026-11-20', d)).toBe('today');
    expect(chipOf('2026-11-21', d)).toBe('tomorrow');
    expect(chipOf('2026-11-22', d)).toBe('after');
    expect(chipOf('2026-11-23', d)).toBe('other');
    expect(chipOf('', d)).toBe('other');
    expect(chipOf('2026-11-20', undefined)).toBe('other');
  });
});
