import { describe, expect, it } from 'vitest';
import { SUSPECT_MS, checkClock, memoryClockStore, noteSeen, noteServerDate, offsetFromDate, type ClockMarks } from '../../src/sync/clock';
import { httpTransport } from '../../src/sync/http';

const T = Date.parse('2026-12-01T10:00:00Z');
const hdr = (ms: number) => new Date(ms).toUTCString();   // an HTTP Date header: whole seconds, GMT

describe('offsetFromDate', () => {
  it('is server minus phone, from the HTTP Date header', () => {
    expect(offsetFromDate(hdr(T + 8 * 86400000), T)).toBe(8 * 86400000);
    expect(offsetFromDate(hdr(T - 5000), T)).toBe(-5000);
  });
  it('is unknown (never a guess) for a missing or unreadable header', () => {
    for (const h of [undefined, null, '', 'yesterday', 'Mon, 99 Foo 2026']) expect(offsetFromDate(h, T)).toBeUndefined();
  });
});

describe('checkClock', () => {
  it('says nothing is wrong when no anchor is known yet (unknown is not a flag)', () => {
    expect(checkClock(T, {})).toEqual({ back: false, suspect: false });
  });
  it('flags «suspect» when the phone is more than 10 minutes off the server, either way', () => {
    expect(checkClock(T, { offsetMs: SUSPECT_MS + 1 }).suspect).toBe(true);
    expect(checkClock(T, { offsetMs: -(SUSPECT_MS + 1) }).suspect).toBe(true);
    expect(checkClock(T, { offsetMs: SUSPECT_MS }).suspect).toBe(false);
    expect(checkClock(T, { offsetMs: -3000 }).suspect).toBe(false);
  });
  it('flags «back» when now is earlier than the newest moment seen, with no network', () => {
    expect(checkClock(T - 1, { newestMs: T })).toEqual({ back: true, suspect: false });
    expect(checkClock(T, { newestMs: T }).back).toBe(false);
    expect(checkClock(T + 1000, { newestMs: T }).back).toBe(false);
  });
  it('escape attempt: a phone clock 8 days fast stays flagged, and a clock set back afterwards is flagged too', () => {
    const marks: ClockMarks = {};
    const fast = T + 8 * 86400000;
    noteServerDate(hdr(T), fast, memoryClockStore(marks));      // the server says T, the phone says T + 8 days
    expect(checkClock(fast, marks).suspect).toBe(true);
    noteSeen(fast, memoryClockStore(marks));                    // the phone then records things at its fast time
    expect(checkClock(T, marks).back).toBe(true);               // clock corrected offline: it now reads earlier than what the phone saw
  });
  it('an unreadable «now» is never reported as fine', () => {
    expect(checkClock(Number.NaN, { offsetMs: 0, newestMs: T })).toEqual({ back: true, suspect: true });
  });
});

describe('the stored marks', () => {
  it('keep the latest offset and only ever the NEWEST moment seen', () => {
    const marks: ClockMarks = {}; const s = memoryClockStore(marks);
    noteServerDate(hdr(T + 60000), T, s); expect(marks.offsetMs).toBe(60000);
    noteServerDate('garbage', T, s); expect(marks.offsetMs).toBe(60000);   // a bad header changes nothing
    noteSeen(T + 5000, s); noteSeen(T, s); noteSeen(Number.NaN, s); noteSeen('2026-12-01T10:00:09Z', s);
    expect(marks.newestMs).toBe(T + 9000);
  });
  it('a store that throws never breaks the caller', () => {
    const bad = { read: () => { throw new Error('blocked'); }, write: () => { throw new Error('blocked'); } };
    expect(() => noteServerDate(hdr(T), T, bad)).not.toThrow();
    expect(() => noteSeen(T, bad)).not.toThrow();
  });
});

describe('the sync transport records the server date', () => {
  it('reads the Date header of an answer into the marks without changing the answer', async () => {
    const marks: ClockMarks = {};
    const fetcher = (async () => new Response('[]', { status: 200, headers: { date: hdr(Date.now() + 11 * 60000) } })) as unknown as typeof fetch;
    const tr = httpTransport({ url: 'https://x.example', apiKey: 'k', token: async () => 't' }, fetcher, memoryClockStore(marks));
    expect(await tr.applyOps([])).toEqual([]);
    expect(Math.abs((marks.offsetMs ?? 0) - 11 * 60000)).toBeLessThan(5000);   // the header has whole seconds, and a moment passes
    expect(checkClock(Date.now(), marks).suspect).toBe(true);
  });
});
