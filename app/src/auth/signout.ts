import { signal } from '@preact/signals';
import { BACKEND } from '../config';
import { logout, refreshSession, RefreshRefused, MIN_LEFT_MS, type Endpoint, type Session } from './gotrue';
import { saveSession } from './store';
import { rememberSignedOutOwner } from './role';

/** 'not-reached' = this phone is signed out, but the auth server did not hear it (no connection, server error): shown on the sign-in screen until the next sign-in. */
export const signOutNote = signal<'not-reached' | undefined>(undefined);

/**
 * «Αποσύνδεση»: the phone is cleared FIRST (a hanging request never keeps the owner screens open), then the auth server is told to end the session.
 * 'closed' = the server session is gone (or was already gone: a refused refresh token); 'not-reached' = it may still be alive: the person must sign in again online and sign out again.
 */
export async function signOutEverywhere(e: Endpoint, s: Session, now: number, save: (s: Session | undefined) => Promise<void>, f: typeof fetch = fetch): Promise<'closed' | 'not-reached'> {
  await save(undefined);
  try {
    let token = s.access_token;
    if (s.expires_at - now <= MIN_LEFT_MS) token = (await refreshSession(e, s, now, f)).access_token;   // an expired access token cannot sign out
    await logout(e, token, f);
    return 'closed';
  } catch (err) {
    return err instanceof RefreshRefused && err.dead ? 'closed' : 'not-reached';
  }
}

/** The button: signs out and remembers this phone was an owner phone (so it shows only the sign-in screen from now on). */
export async function signOutNow(s: Session): Promise<void> {
  signOutNote.value = undefined;
  await rememberSignedOutOwner();
  const result = await signOutEverywhere(BACKEND, s, Date.now(), saveSession);
  signOutNote.value = result === 'closed' ? undefined : 'not-reached';
}
