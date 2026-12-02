import { describe, expect, it } from 'vitest';
import type { Session } from '../../src/auth/gotrue';
import { logout, revokeOnServer } from '../../src/auth/signout';

const E = { url: 'https://x.example', apiKey: 'pub' };
const live: Session = { access_token: 'a0', refresh_token: 'r0', expires_at: 10_000_000, email: 'bora@example.org', user_id: 'u1' };
type Call = { url: string; init: RequestInit };
const fake = (status: number) => { const calls: Call[] = []; const f = (async (url: string, init: RequestInit) => { calls.push({ url, init }); return { ok: status < 300, status, json: async () => ({}) }; }) as unknown as typeof fetch; return { f, calls }; };

describe('server sign-out (hata-74)', () => {
  it('posts the logout with the access token and the global scope', async () => {
    const { f, calls } = fake(204);
    await logout(E, 'a0', f);
    expect(calls[0]!.url).toBe('https://x.example/auth/v1/logout?scope=global');
    expect(calls[0]!.init.method).toBe('POST');
    expect(calls[0]!.init.headers).toMatchObject({ authorization: 'Bearer a0', apikey: 'pub' });
  });
  it('a 401 means the session is already gone (fine); any other refusal is an error', async () => {
    await expect(logout(E, 'a0', fake(401).f)).resolves.toBeUndefined();
    await expect(logout(E, 'a0', fake(500).f)).rejects.toThrow('HTTP 500');
  });
  it('reports whether the server was reached', async () => {
    const ok = fake(204);
    expect(await revokeOnServer(E, live, 1_000_000, ok.f)).toBe('closed');
    expect(ok.calls).toHaveLength(1);
    const down = (async () => { throw new TypeError('network'); }) as unknown as typeof fetch;
    expect(await revokeOnServer(E, live, 1_000_000, down)).toBe('not-reached');
    expect(await revokeOnServer(E, live, 1_000_000, fake(503).f)).toBe('not-reached');
  });
  it('an expired access token is refreshed first; a dead refresh token means the server session is already gone', async () => {
    const grant = { access_token: 'a1', refresh_token: 'r1', expires_in: 3600, user: { id: 'u1', email: 'bora@example.org' } };
    const calls: Call[] = [];
    const f = (async (url: string, init: RequestInit) => { calls.push({ url, init }); return url.includes('grant_type=refresh_token') ? { ok: true, status: 200, json: async () => grant } : { ok: true, status: 204, json: async () => ({}) }; }) as unknown as typeof fetch;
    expect(await revokeOnServer(E, live, live.expires_at, f)).toBe('closed');
    expect(calls[1]!.init.headers).toMatchObject({ authorization: 'Bearer a1' });
    expect(await revokeOnServer(E, live, live.expires_at, fake(400).f)).toBe('closed');
  });
});
