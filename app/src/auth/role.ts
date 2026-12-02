import { signal } from '@preact/signals';
import { db } from '../db';
import { putLocal } from '../repo';
import { session } from './gotrue';
import { loadSession } from './store';

/**
 * What THIS phone is, remembered on the phone only (device-local setting «role», never queued for the server).
 * A phone that claimed a worker's invitation is a WORKER phone for good: when its session dies (the refresh is refused, the owner removes the worker,
 * «Αποσύνδεση») it shows the sign-in screen and never the owner's screens over the farm's data it pulled.
 * undefined = this phone has never claimed an invitation (an owner's phone, or a fresh one).
 */
export type DeviceRole = 'worker' | 'owner';   // 'owner' = this phone signed out («Αποσύνδεση»): it shows only the sign-in screen until someone signs in again
const KEY = 'role';
export const deviceRole = signal<DeviceRole | undefined>(undefined);
/** false until the stored role has been read: the app shows nothing in between (a worker phone must never flash the owner screens). */
export const deviceRoleLoaded = signal(false);

export async function loadDeviceRole(): Promise<void> {
  try {
    const v = (await db.settings.get(KEY))?.value;
    deviceRole.value = v === 'worker' || v === 'owner' ? v : undefined;
    signOutNotReached.value = (await db.settings.get(NOT_REACHED))?.value === true;   // the server session may still be open: say so again after a reload
    if (!session.value) { const stored = await loadSession(); if (stored) session.value = stored; }   // read BEFORE the first screen: a signed-in owner never flashes the sign-in screen
  }
  catch { /* unreadable storage: no role is claimed here */ }
  finally { deviceRoleLoaded.value = true; }
}
/** Called when an invitation was claimed: from now on this phone is a worker phone. */
export async function rememberWorkerPhone(): Promise<void> { deviceRole.value = 'worker'; await putLocal(db, KEY, 'worker'); }
/** Called by «Αποσύνδεση» on a phone that is not a worker phone. */
export async function rememberSignedOutOwner(): Promise<void> { if (deviceRole.value === 'worker') return; deviceRole.value = 'owner'; await putLocal(db, KEY, 'owner'); }
/** «Αποσύνδεση» signed this phone out but the auth server did not hear it (shown on the sign-in screen). Also kept on the phone (a yes/no flag, no token, no address) so a reload does not hide it. */
export const signOutNotReached = signal(false);
const NOT_REACHED = 'signout_not_reached';
export async function storeSignOutNotReached(v: boolean): Promise<void> { try { await putLocal(db, NOT_REACHED, v); } catch { /* the flag is a warning only */ } }
/** A successful sign-in: the sign-out warning is over, and a phone that signed out is no longer «signed out»: if the session dies later (e.g. a global sign-out from another device) it shows the warn chip, not the lock screen.
 *  Called BEFORE the session is saved: the screen reaches «signed in» only after both writes have committed, so a quick reload can never find the old marks. */
export async function clearSignedOutMarks(): Promise<void> {
  await storeSignOutNotReached(false);
  const wasOwner = deviceRole.value === 'owner';
  if (wasOwner) { try { await putLocal(db, KEY, null); } catch { /* the role stays «owner» on disk until the next sign-in */ } }
  signOutNotReached.value = false;
  if (wasOwner) deviceRole.value = undefined;
}
