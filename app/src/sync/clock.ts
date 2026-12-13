// Clock sanity (hata-13 detects; tp-18 acts, Bora 2026-11-30). The harvest gate reads the phone's own clock; this module notes whether that clock can be believed.
// `clockWrong` is the one yes/no the harvest screen (red line) and the harvest gate (shut until the clock is right) both read.

/** The phone may differ from the server by this much before it counts as «suspect». */
export const SUSPECT_MS = 10 * 60_000;

/** What the phone has learned: `offsetMs` = server time minus phone time at the last answer; `newestMs` = the newest moment this phone has ever seen (a record, a pull). */
export interface ClockMarks { offsetMs?: number; newestMs?: number }
export interface ClockStore { read(): ClockMarks; write(m: ClockMarks): void }

/** Server minus phone from an HTTP `Date` header (whole seconds). A missing or unreadable header gives undefined: no offset is ever invented. */
export function offsetFromDate(header: string | null | undefined, localNowMs: number): number | undefined {
  if (!header) return undefined;
  const ms = Date.parse(header);
  return Number.isNaN(ms) || Number.isNaN(localNowMs) ? undefined : ms - localNowMs;
}

/**
 * `back`: now is earlier than the newest moment the phone has seen (works with no network). `suspect`: the last server answer put the phone more than 10 minutes
 * away from the server. A missing anchor raises no flag, but an unreadable `now` raises both: it is never reported as fine.
 */
export function checkClock(nowMs: number, marks: ClockMarks): { back: boolean; suspect: boolean } {
  if (Number.isNaN(nowMs)) return { back: true, suspect: true };
  return {
    back: marks.newestMs !== undefined && nowMs < marks.newestMs,
    suspect: marks.offsetMs !== undefined && Math.abs(marks.offsetMs) > SUSPECT_MS,
  };
}

const KEY = 'aloni.clock';
/** The phone's own storage; a blocked or empty one just means «nothing known yet». */
export const browserClockStore: ClockStore = {
  read() {
    try {
      const v = JSON.parse(localStorage.getItem(KEY) ?? '{}') as ClockMarks; const m: ClockMarks = {};
      if (typeof v.offsetMs === 'number') m.offsetMs = v.offsetMs;
      if (typeof v.newestMs === 'number') m.newestMs = v.newestMs;
      return m;
    } catch { return {}; }
  },
  write(m) { try { localStorage.setItem(KEY, JSON.stringify(m)); } catch { /* storage blocked: nothing to remember */ } },
};
/** An in-memory store over the given object (tests). */
export const memoryClockStore = (marks: ClockMarks): ClockStore => ({ read: () => ({ ...marks }), write: (m) => { marks.offsetMs = m.offsetMs; marks.newestMs = m.newestMs; } });

const safely = (f: () => void): void => { try { f(); } catch { /* a broken store never breaks a sync round */ } };

/** Stores the offset from one server answer's `Date` header. An unreadable header changes nothing. */
export function noteServerDate(header: string | null | undefined, localNowMs: number, store: ClockStore = browserClockStore): void {
  const off = offsetFromDate(header, localNowMs);
  if (off === undefined) return;
  safely(() => store.write({ ...store.read(), offsetMs: off }));
}

/** Remembers the newest moment seen (ms, or an ISO time such as a row's created_at). Older or unreadable values change nothing. */
export function noteSeen(at: number | string, store: ClockStore = browserClockStore): void {
  const ms = typeof at === 'number' ? at : Date.parse(at);
  if (Number.isNaN(ms)) return;
  safely(() => { const m = store.read(); if (m.newestMs === undefined || ms > m.newestMs) store.write({ ...m, newestMs: ms }); });
}

/** tp-18: true when the phone's clock is doubtful (set back, or more than 10 minutes off the server, or unreadable). Unknown anchors raise nothing; a store that cannot be read is «nothing known yet». */
export function clockWrong(nowMs: number, store: ClockStore = browserClockStore): boolean {
  let marks: ClockMarks = {};
  try { marks = store.read(); } catch { /* nothing known yet */ }
  const c = checkClock(nowMs, marks);
  return c.back || c.suspect;
}
