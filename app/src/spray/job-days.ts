import { athensToday } from '../plantings/planting';
import { nextDay } from '../orders/tomorrow';

// dv-25: the three day chips of the job form. Calendar days of Europe/Athens (the day after is the NEXT CALENDAR DAY, never +24 h: the clock-change days are 23 and 25 hours long).
export interface JobDays { today: string; tomorrow: string; after: string }
export type DayChip = 'today' | 'tomorrow' | 'after' | 'other';

/** Today, tomorrow and the day after in Athens; undefined when the clock cannot be read (the form then offers only the date picker). */
export function jobDays(now: Date): JobDays | undefined {
  const today = athensToday(now);
  if (!today) return undefined;
  const tomorrow = nextDay(today);
  return { today, tomorrow, after: nextDay(tomorrow) };
}

/** Which chip a day belongs to; every other day (and every day when there are no chips) belongs to «Άλλη…». */
export function chipOf(day: string, days: JobDays | undefined): DayChip {
  if (!days) return 'other';
  return day === days.today ? 'today' : day === days.tomorrow ? 'tomorrow' : day === days.after ? 'after' : 'other';
}
