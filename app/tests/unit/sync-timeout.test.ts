import 'fake-indexeddb/auto';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { requestTimeout, httpMediaPut, httpTransport } from '../../src/sync/http';
import { createRunner, syncError } from '../../src/sync/run';
import { TEST_FARM_ID as F, newDb } from '../helpers/factories';

const E = { url: 'https://x.example', apiKey: 'pub', token: async () => 't' };
/** A network that never answers, but honours the abort signal like a real fetch. */
const hang = (() => { let calls = 0; const f = ((_u: string, init?: RequestInit) => { calls++; return new Promise((_, rej) => { init?.signal?.addEventListener('abort', () => rej(new DOMException('aborted', 'AbortError'))); }); }) as unknown as typeof fetch; return Object.assign(f, { calls: () => calls }); })();

const until = async (n: number) => { for (let i = 0; i < 500 && hang.calls() < n; i++) await new Promise((r) => setImmediate(r)); };   // the round reads IndexedDB first; the request (and its deadline) starts a moment later

afterEach(() => { vi.useRealTimers(); syncError.value = undefined; });

describe('a request that never answers', () => {
  it('ends the round as failed with a visible error, and the next round is not skipped', async () => {
    const db = await newDb();
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    const run = createRunner({ db, transport: async () => httpTransport(E, hang), farm: () => F, online: () => true, changed: () => {} });
    const first = run.tick();
    await until(1);
    await vi.advanceTimersByTimeAsync(requestTimeout.ms + 1);
    expect(await first).toBe('failed');
    expect(syncError.value).toMatch(/timed out/);
    const second = run.tick();
    await until(2);
    await vi.advanceTimersByTimeAsync(requestTimeout.ms + 1);
    expect(await second).toBe('failed');   // it ran (and failed again), it was not 'skipped'
    expect(hang.calls()).toBeGreaterThanOrEqual(2);
  });

  it('does not cut a call short before the deadline (escape attempt: a slow but answering link)', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    const slow = (() => new Promise((res) => { setTimeout(() => res({ ok: true, status: 200, json: async () => ({ rows: [], more: false, reset: false, cursor: null }) }), requestTimeout.ms - 1000); })) as unknown as typeof fetch;
    const p = httpTransport(E, slow).pull(F, null, 10);
    await vi.advanceTimersByTimeAsync(requestTimeout.ms);
    await expect(p).resolves.toMatchObject({ more: false });
  });

  it('also ends a queued-job call and a photo upload', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    const r = expect(httpTransport(E, hang).rpc!('claim_job', {})).rejects.toThrow(/timed out/);
    const m = expect(httpMediaPut(E, F, hang)({ id: 'ph1', mime: 'image/jpeg', bytes: new ArrayBuffer(1) })).rejects.toThrow(/timed out/);
    await vi.advanceTimersByTimeAsync(requestTimeout.ms + 1);
    await r; await m;
  });

  it('a real network error still passes through unchanged', async () => {
    const boom = (async () => { throw new TypeError('Failed to fetch'); }) as unknown as typeof fetch;
    await expect(httpTransport(E, boom).pull(F, null, 10)).rejects.toThrow('Failed to fetch');
  });
});
