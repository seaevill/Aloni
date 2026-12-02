// «Αποσύνδεση», in the order that matters. Only SignIn.tsx imports this, so it lives in the lazy sign-in chunk, not in the first load.
import { BACKEND } from '../config';
import type { Session } from './gotrue';
import { rememberSignedOutOwner, signOutNotReached, storeSignOutNotReached } from './role';
import { saveSession } from './store';

/** The phone is cleared FIRST (nothing can keep the owner screens open, even if the role cannot be written), then the auth server is told. «Not reached» (a chunk or a request that fails) is kept on the phone from the start and removed only when the server says it is closed. */
export async function signOut(s: Session): Promise<void> {
  signOutNotReached.value = false;
  try { await rememberSignedOutOwner(); } catch { /* the role was not stored: the session is still cleared below */ } finally { await saveSession(undefined).catch(() => undefined); }
  await storeSignOutNotReached(true);
  let closed = false;
  try { closed = (await (await import('./signout')).revokeOnServer(BACKEND, s, Date.now())) === 'closed'; } catch { /* the chunk could not be fetched: not reached */ }
  if (closed) await storeSignOutNotReached(false); else signOutNotReached.value = true;
}
