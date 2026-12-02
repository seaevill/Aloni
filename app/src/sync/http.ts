// The real Transport: Supabase's REST endpoints (PostgREST RPC) with the user's own session token. Built only when a project URL and an account exist.
import type { ServerAnswer } from '../repo/sync-apply';
import { browserClockStore, noteServerDate, type ClockStore } from './clock';
import type { PullAnswer, Transport } from './engine';

export interface Endpoint { url: string; apiKey: string; token: () => Promise<string>; /** The signed-in account's id (for the membership question). */ user?: () => string | undefined }

/** A request that never answers (captive portal, half-open mobile link) must end as an error, or the runner's busy flag stays on and every later round is skipped in silence. */
export const requestTimeout = { ms: 30_000 };

/** Runs one call with a deadline that covers the whole exchange (headers and body). On expiry the fetch is aborted and the call throws, so the runner records syncError and the next round retries. */
async function timed<T>(what: string, run: (signal: AbortSignal) => Promise<T>): Promise<T> {
  const ctl = new AbortController(); let expired = false;
  const ms = requestTimeout.ms; const timer = setTimeout(() => { expired = true; ctl.abort(); }, ms);
  try { return await run(ctl.signal); }
  catch (err) { if (expired) throw new Error(`${what}: timed out after ${ms / 1000} s`); throw err; }
  finally { clearTimeout(timer); }
}

export function httpTransport(e: Endpoint, fetcher: typeof fetch = fetch, clock: ClockStore = browserClockStore): Transport {
  const seen = (res: Response): void => noteServerDate(res.headers?.get('date'), Date.now(), clock);   // clock sanity (hata-13): note the server's time, change nothing else
  const call = (fn: string, body: unknown): Promise<unknown> => timed(fn, async (signal) => {
    const res = await fetcher(`${e.url}/rest/v1/rpc/${fn}`, { method: 'POST', headers: { 'content-type': 'application/json', apikey: e.apiKey, authorization: `Bearer ${await e.token()}` }, body: JSON.stringify(body), signal });
    seen(res);
    if (!res.ok) throw new Error(`${fn}: HTTP ${res.status}`);
    return res.json();
  });
  return {
    rpc: (name, args) => timed(name, async (signal) => {
      const res = await fetcher(`${e.url}/rest/v1/rpc/${name}`, { method: 'POST', headers: { 'content-type': 'application/json', apikey: e.apiKey, authorization: `Bearer ${await e.token()}` }, body: JSON.stringify(args), signal });
      seen(res);
      if (res.ok) { const b = (await res.json().catch(() => undefined)) as { status?: string } | undefined; return b?.status === 'taken' ? { ok: false, code: 'taken', reason: 'taken' } : { ok: true }; }   // claim_job answers «taken» to the loser of the race: a final answer, not a failure
      if (res.status >= 400 && res.status < 500 && res.status !== 401 && res.status !== 408 && res.status !== 429) {   // 401 = the token ran out: not a refusal of the record, so it stays queued and goes again with a fresh token
        const b = (await res.json().catch(() => ({}))) as { code?: string; message?: string }; return { ok: false, code: b.code ?? String(res.status), reason: b.message ?? `HTTP ${res.status}` }; }
      throw new Error(`${name}: HTTP ${res.status}`);
    }),
    async membership(farmId) {   // hata-93: the account's OWN farm_members row (policy members_self shows it even when active = false). No row = no membership.
      const me = e.user?.(); if (!me) throw new Error('membership: no account');
      const res = await timed('membership', async (signal) => fetcher(`${e.url}/rest/v1/farm_members?farm_id=eq.${encodeURIComponent(farmId)}&user_id=eq.${encodeURIComponent(me)}&select=active`, { headers: { apikey: e.apiKey, authorization: `Bearer ${await e.token()}` }, signal }));
      if (!res.ok) throw new Error(`membership: HTTP ${res.status}`);
      const rows = (await res.json()) as Array<{ active?: unknown }>;
      return Array.isArray(rows) && rows.some((r) => r.active !== false) ? 'active' : 'inactive';
    },
    async weather(farmId) { return (await call('farm_weather', { p_farm: farmId })) as Array<{ parcel_id: string; days: unknown[] }>; },
    async applyOps(ops) { return (await call('apply_ops', { p_ops: ops })) as Array<ServerAnswer & { op_id: string }>; },
    async pull(farmId, cursor, limit) {
      const r = (await call('pull', { p_farm: farmId, p_cursor: cursor, p_limit: limit })) as { rows: Array<{ table: string; x: string; seq: number; row: PullAnswer['rows'][number]['row'] }>; more: boolean; reset: boolean; cursor: unknown };
      return { rows: r.rows, more: r.more, reset: r.reset, cursor: r.cursor };
    },
  };
}

/** Photos: Supabase Storage, bucket `photos`, path `<farm>/<photo id>`; the bytes exactly as stored. (The bucket and its policy are created by a migration that is NOT written yet: until then a photo upload is refused and reported.) */
export function httpMediaPut(e: Endpoint, farmId: string, fetcher: typeof fetch = fetch): (m: { id: string; mime: string; bytes: ArrayBuffer }) => Promise<void> {
  return (m) => timed(`photo ${m.id}`, async (signal) => {
    const res = await fetcher(`${e.url}/storage/v1/object/photos/${farmId}/${m.id}`, { method: 'POST', headers: { 'content-type': m.mime, apikey: e.apiKey, authorization: `Bearer ${await e.token()}`, 'x-upsert': 'false' }, body: m.bytes, signal });
    if (!res.ok && res.status !== 409) throw new Error(`photo ${m.id}: HTTP ${res.status}`);   // 409 = already there (an earlier, interrupted upload)
  });
}
