import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { Row } from '../../src/db/schema';
import { buildHarvest } from '../../src/spray/harvest';
import { clockWrong, memoryClockStore, noteSeen, noteServerDate, type ClockMarks } from '../../src/sync/clock';
import el from '../../src/i18n/el.json';
import tr from '../../src/i18n/tr.json';
import en from '../../src/i18n/en.json';
import hi from '../../src/i18n/hi.json';

// tp-18 (Bora, 2026-11-30, BORA.md item 22): when the phone's clock is doubtful (hata-13 detects it) the screen says so in red and the harvest gate stays shut until the clock is right. Fictional data only.
const T = Date.parse('2026-12-01T10:00:00Z');
const DAY = 86_400_000;
const hdr = (ms: number) => new Date(ms).toUTCString();
const PL: Row[] = [{ id: 'g', farm_id: 'f', parcel_id: 'P', crop_id: 'c', status: 'growing' }];
const input = { plantingId: 'g', crates: '5', harvestedAt: '2026-12-01T09:00:00Z', note: '', cutBy: 'w1' };
const run = (nowIso: string, clockBad?: boolean) => buildHarvest(input, [], [], 'f', nowIso, 'h1', PL, [], clockBad);

describe('clockWrong (the one yes/no the screen and the gate share)', () => {
  it('is false when nothing is known yet and when the phone is within 10 minutes of the server', () => {
    expect(clockWrong(T, memoryClockStore({}))).toBe(false);
    const marks: ClockMarks = {};
    noteServerDate(hdr(T), T + 5000, memoryClockStore(marks));
    expect(clockWrong(T + 5000, memoryClockStore(marks))).toBe(false);
  });
  it('is true for a phone 8 days fast (the server said T, the phone says T + 8 days)', () => {
    const marks: ClockMarks = {};
    noteServerDate(hdr(T), T + 8 * DAY, memoryClockStore(marks));
    expect(clockWrong(T + 8 * DAY, memoryClockStore(marks))).toBe(true);
  });
  it('is true when the clock was set back below the newest moment the phone saw, and when «now» is unreadable', () => {
    const marks: ClockMarks = {};
    noteSeen(T + 8 * DAY, memoryClockStore(marks));
    expect(clockWrong(T, memoryClockStore(marks))).toBe(true);
    expect(clockWrong(Number.NaN, memoryClockStore({}))).toBe(true);
  });
  it('a store that cannot be read never opens or breaks the answer', () => {
    const broken = { read: () => { throw new Error('blocked'); }, write: () => undefined };
    expect(clockWrong(T, broken)).toBe(false);
  });
});

describe('the harvest gate with a doubtful clock (escape attempts)', () => {
  it('a free planting is saved when the clock is fine, and refused (no row) when it is not', () => {
    expect(run('2026-12-01T10:00:00.000Z', false).ok).toBe(true);
    const r = run('2026-12-01T10:00:00.000Z', true);
    expect(r).toMatchObject({ ok: false, clock: true });
    expect('row' in r).toBe(false);
  });
  it('refused with every other field valid; a typed harvest time in the past does not help', () => {
    const r = buildHarvest({ ...input, harvestedAt: '2026-11-01T09:00:00Z' }, [], [], 'f', '2026-12-09T10:00:00.000Z', 'h2', PL, [], true);
    expect(r.ok).toBe(false);
  });
  it('a refused harvest for another reason does not claim the clock is wrong', () => {
    const r = buildHarvest({ ...input, crates: '' }, [], [], 'f', '2026-12-01T10:00:00.000Z', 'h3', PL, [], false);
    expect(r).toMatchObject({ ok: false, crates: true });
    expect((r as { clock?: true }).clock).toBeUndefined();
  });
});

describe('the red line', () => {
  it('uses Bora\'s own approved Greek words, and exists in tr, en and hi', () => {
    expect(el['harvest.clock.wrong']).toBe('η ώρα του κινητού είναι λάθος');
    for (const d of [tr, en, hi]) expect(String((d as Record<string, string>)['harvest.clock.wrong'] ?? '').length).toBeGreaterThan(0);
  });
  it('the form draws it and keeps the save button shut while the clock is wrong', () => {
    const src = readFileSync(new URL('../../src/ui/HarvestForm.tsx', import.meta.url), 'utf8');
    expect(src).toMatch(/data-testid="harvest-clock-wrong"/);
    expect(src).toMatch(/disabled=\{busy \|\| blocked !== undefined \|\| wrongClock\}/);
    expect(src).toMatch(/clockWrong\(Date\.now\(\)\)\s*\)?;?[\s\S]*buildHarvest|buildHarvest\([^\n]*clockWrong\(/);
  });
});
