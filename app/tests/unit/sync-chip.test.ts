import { describe, expect, it } from 'vitest';
import { lineTone, syncChip, type ChipInput } from '../../src/sync/chip';

// B5: the sync chip says only what the code really knows: the last round that WORKED (its clock time), offline, how many records wait, and that the last round failed.
const NOW = Date.parse('2026-11-21T14:33:00Z');
const base: ChipInput = { connected: true, enabled: true, online: true, pending: 0, rejected: 0, failed: false, stuck: false, signedOut: false, lastOk: undefined, now: NOW };
const say = (over: Partial<ChipInput>) => syncChip({ ...base, ...over }, (iso) => iso.slice(11, 16));

describe('the sync chip', () => {
  it('says nothing when there is no server or the owner has not switched sync on', () => {
    expect(say({ connected: false })).toBeUndefined();
    expect(say({ enabled: false })).toBeUndefined();
  });
  it('healthy: «sync works · last: HH:MM» only after a round really worked; before that it says it is waiting for the first one', () => {
    expect(say({ lastOk: '2026-11-21T14:32:10Z' })).toEqual({ keys: [{ key: 'sync.ok' }, { key: 'sync.last', vars: { t: '14:32' } }], tone: 'ok' });
    expect(say({})).toEqual({ keys: [{ key: 'sync.waiting' }], tone: 'calm' });
  });
  it('records waiting are counted exactly and the last good time stays visible', () => {
    expect(say({ pending: 3, lastOk: '2026-11-21T14:32:10Z' })).toEqual({ keys: [{ key: 'sync.pending', n: 3 }, { key: 'sync.last', vars: { t: '14:32' } }], tone: 'calm' });
  });
  it('offline wins over «works»: it never claims a connection that is not there', () => {
    const r = say({ online: false, pending: 2, lastOk: '2026-11-21T14:32:10Z' });
    expect(r?.keys.map((k) => k.key)).toEqual(['sync.offline', 'sync.pending', 'sync.last']);
    expect(r?.keys.some((k) => k.key === 'sync.ok')).toBe(false);
    expect(r?.tone).toBe('calm');
  });
  it('a failed round is said plainly, with the last good time; it is never shown as «works»', () => {
    const r = say({ failed: true, pending: 1, lastOk: '2026-11-21T14:32:10Z' });
    expect(r?.keys.map((k) => k.key)).toEqual(['sync.pending', 'sync.error', 'sync.last']);
    expect(r?.tone).toBe('warn');
    expect(say({ failed: true })?.keys.map((k) => k.key)).toEqual(['sync.error']);
  });
  it('records the server REFUSED are never hidden behind «works»: they are counted, and «works» is not said (Codex-style review MUST 1)', () => {
    const r = say({ rejected: 2, lastOk: '2026-11-21T14:32:10Z' });
    expect(r?.keys.map((k) => k.key)).toEqual(['sync.refused', 'sync.last']);
    expect(r?.keys[0]).toEqual({ key: 'sync.refused', n: 2 });
    expect(r?.tone).toBe('warn');
  });
  it('«works» needs a RECENT round: after 3 minutes without a good round only the last time is shown (review MUST 3)', () => {
    const old = say({ lastOk: '2026-11-21T14:28:00Z' });                       // 5 minutes before NOW
    expect(old?.keys.map((k) => k.key)).toEqual(['sync.last']);
    expect(old?.tone).toBe('calm');
    expect(say({ lastOk: '2026-11-21T14:31:30Z' })?.keys.map((k) => k.key)).toEqual(['sync.ok', 'sync.last']);   // 90 s ago: still fresh
  });
});

// hata-11: signed out with records waiting. The runner sends nothing without a session, so a calm «N waiting» would stay on for ever: the chip must say plainly that the records are only on this phone until an account is connected.
describe('the sync chip while signed out (hata-11)', () => {
  it('records waiting and no session: a WARN chip with the «saved on the phone, sent when an account connects» line, not a calm count', () => {
    const r = say({ signedOut: true, pending: 1 });
    expect(r).toEqual({ keys: [{ key: 'sync.local' }], tone: 'warn' });
  });
  it('offline and signed out: both are said, still warn', () => {
    const r = say({ signedOut: true, pending: 2, online: false });
    expect(r?.keys.map((k) => k.key)).toEqual(['sync.offline', 'sync.local']);
    expect(r?.tone).toBe('warn');
  });
  it('escape attempt: a stale «last good round» never turns a signed-out chip into «works» or hides the warning', () => {
    const r = say({ signedOut: true, pending: 1, lastOk: '2026-11-21T14:32:30Z' });
    expect(r?.tone).toBe('warn');
    expect(r?.keys.some((k) => k.key === 'sync.ok')).toBe(false);
    expect(r?.keys[0]).toEqual({ key: 'sync.local' });
  });
  it('signed out with NOTHING waiting changes nothing: no false alarm', () => {
    expect(say({ signedOut: true })).toEqual({ keys: [{ key: 'sync.waiting' }], tone: 'calm' });
  });
  it('signed in keeps the old behaviour exactly', () => {
    expect(say({ signedOut: false, pending: 3 })?.tone).toBe('calm');
  });
});

describe('the sync chip with a stuck hold (hata-98)', () => {
  it('waiting and will retry (not stuck yet): records are counted, it is never «works»', () => {
    const r = say({ pending: 1, lastOk: undefined });
    expect(r?.keys).toEqual([{ key: 'sync.pending', n: 1 }]);
    expect(r?.keys.some((k) => k.key === 'sync.ok')).toBe(false);
  });
  it('stuck: says so next to the count, is a warning, and is never «works» even with a recent good time', () => {
    const r = say({ pending: 2, stuck: true, lastOk: '2026-11-21T14:32:10Z' });
    expect(r?.keys.map((k) => k.key)).toEqual(['sync.pending', 'sync.stuck', 'sync.last']);
    expect(r?.tone).toBe('warn');
  });
  it('offline wins: no «stuck» claim while the phone has no signal', () => {
    expect(say({ online: false, pending: 2, stuck: true })?.keys.some((k) => k.key === 'sync.stuck')).toBe(false);
  });
  it('signed out wins: the line says the records wait for an account, not «stuck»', () => {
    expect(say({ signedOut: true, pending: 2, stuck: true })?.keys.some((k) => k.key === 'sync.stuck')).toBe(false);
  });
});


// dv-23: the tone of the line. Offline alone and offline with records waiting are neutral; a real problem stays warn even offline.
describe('the tone of the sync line (dv-23)', () => {
  const tone = (over: Partial<ChipInput>) => lineTone(say({ online: false, ...over })?.tone, true, true);
  it('plain offline and offline with a waiting queue are neutral (never amber or red)', () => {
    expect(tone({})).toBe('neutral');
    expect(tone({ pending: 3, lastOk: '2026-11-21T14:32:10Z' })).toBe('neutral');
  });
  it('a real problem stays warn offline: refused, failed, signed out with records waiting', () => {
    expect(tone({ rejected: 1 })).toBe('warn');
    expect(tone({ failed: true })).toBe('warn');
    expect(tone({ signedOut: true, pending: 2 })).toBe('warn');
  });
  it('online keeps the chip tone; with a server but no live view the old amber stays; with no server it is calm', () => {
    expect(lineTone('ok', true, false)).toBe('ok');
    expect(lineTone(undefined, true, false)).toBe('warn');
    expect(lineTone(undefined, false, false)).toBe('calm');
    expect(lineTone(undefined, false, true)).toBe('neutral');
  });
});
