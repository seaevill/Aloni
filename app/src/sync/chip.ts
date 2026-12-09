// What the sync chip may say (B5). Only what the code KNOWS: the clock time of the last round that really worked, offline, how many records wait, how many the server REFUSED, that the last round failed.
// Signed out with records waiting says so plainly (warn): they stay on the phone until an account connects. «Works» needs ALL of: online, nothing waiting, nothing refused, no failure, and a good round that is RECENT. It never claims a connection without that, and offline always wins.
export const FRESH_MS = 180_000;   // the runner goes every minute: a good round older than 3 minutes is not «works» any more
export interface ChipInput { connected: boolean; enabled: boolean; online: boolean; pending: number; rejected: number; failed: boolean; stuck: boolean; signedOut: boolean; lastOk: string | undefined; now: number }
export type ChipPart = { key: 'sync.ok' | 'sync.waiting' | 'sync.stuck' | 'sync.offline' | 'sync.error' | 'sync.local' } | { key: 'sync.pending' | 'sync.refused'; n: number } | { key: 'sync.last'; vars: { t: string } };
export interface ChipView { keys: ChipPart[]; tone: 'ok' | 'calm' | 'warn' }

export function syncChip(i: ChipInput, clock: (iso: string) => string): ChipView | undefined {
  if (!i.connected || !i.enabled) return undefined;
  const keys: ChipPart[] = [];
  const zero = Number('0');
  if (!i.online) keys.push({ key: 'sync.offline' });
  const stuck = i.signedOut && i.pending > zero;                                              // no session: the runner sends nothing, so «N waiting» would be a calm lie that never ends
  if (stuck) keys.push({ key: 'sync.local' });
  else if (i.pending > zero) keys.push({ key: 'sync.pending', n: i.pending });
  if (i.rejected > zero) keys.push({ key: 'sync.refused', n: i.rejected });
  if (i.failed) keys.push({ key: 'sync.error' });
  if (i.stuck && i.online && !i.signedOut) keys.push({ key: 'sync.stuck' });                  // the same record has been held by the server's «not now» again and again (hata-98): said next to the count, never as «works»
  const recent = i.lastOk !== undefined && i.now - Date.parse(i.lastOk) <= FRESH_MS;
  const works = !i.signedOut && i.online && !i.failed && !i.stuck && i.pending === zero && i.rejected === zero && recent;
  if (works) keys.push({ key: 'sync.ok' });
  if (i.lastOk !== undefined && !stuck) keys.push({ key: 'sync.last', vars: { t: clock(i.lastOk) } });
  if (keys.length === zero) return { keys: [{ key: 'sync.waiting' }], tone: 'calm' };
  return { keys, tone: i.failed || i.rejected > zero || stuck || (i.stuck && i.online) ? 'warn' : works ? 'ok' : 'calm' };
}

/** dv-23: the tone of the sync line. Offline is normal in a field and the records are on the phone: neutral, never red or amber. A real problem (refused, failed, stuck, signed out with records waiting: `warn` from syncChip) stays `warn` even offline.
 *  Without a live chip view (a server is connected but sync is not enabled) the line keeps its old amber look (`warn`), exactly as before dv-23; with no server it is calm. */
export type LineTone = 'ok' | 'calm' | 'warn' | 'neutral';
export function lineTone(live: ChipView['tone'] | undefined, connected: boolean, offline: boolean): LineTone {
  const base = live ?? (connected ? 'warn' : 'calm');
  return offline && base !== 'warn' ? 'neutral' : base;
}
