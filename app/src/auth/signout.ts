// Loaded only when someone presses «Αποσύνδεση» (a lazy chunk keeps the first load small; it stands alone on purpose: sharing code with gotrue.ts re-splits the first-load chunks and costs more than it saves).
// The phone itself is cleared BEFORE this is loaded, so a chunk that cannot be fetched offline changes nothing there.
import type { Endpoint, Session } from './gotrue';

const MIN_LEFT_MS = 60_000;
const post = (e: Endpoint, path: string, f: typeof fetch, body: string, token?: string) =>
  f(`${e.url}/auth/v1/${path}`, { method: 'POST', headers: { 'content-type': 'application/json', apikey: e.apiKey, ...(token ? { authorization: `Bearer ${token}` } : {}) }, body });

/** Ends the session on the auth server (scope «global»: every session of this account, so a lost phone is cut off too; refresh tokens are revoked, an access token already issued lives until it expires, max 1 hour). 401 = the session is already gone. */
export async function logout(e: Endpoint, accessToken: string, f: typeof fetch = fetch): Promise<void> {
  const res = await post(e, 'logout?scope=global', f, '{}', accessToken);
  if (!res.ok && res.status !== 401) throw new Error(`sign-out: HTTP ${res.status}`);
}

/** 'closed' = the server session is gone (or was already gone: a refresh token the server refuses with 400/401); 'not-reached' = it may still be alive: the person must sign in again online and sign out again. */
export async function revokeOnServer(e: Endpoint, s: Session, now: number, f: typeof fetch = fetch): Promise<'closed' | 'not-reached'> {
  try {
    let token = s.access_token;
    if (s.expires_at - now <= MIN_LEFT_MS) {                                 // an expired access token cannot sign out: refresh first
      const res = await post(e, 'token?grant_type=refresh_token', f, JSON.stringify({ refresh_token: s.refresh_token }));
      if (res.status === 400 || res.status === 401) return 'closed';
      if (!res.ok) return 'not-reached';
      token = ((await res.json()) as { access_token?: string }).access_token ?? '';
    }
    await logout(e, token, f);
    return 'closed';
  } catch { return 'not-reached'; }
}
