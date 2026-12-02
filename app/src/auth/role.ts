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
    if (!session.value) { const stored = await loadSession(); if (stored) session.value = stored; }   // read BEFORE the first screen: a signed-in owner never flashes the sign-in screen
  }
  catch { /* unreadable storage: no role is claimed here */ }
  finally { deviceRoleLoaded.value = true; }
}
/** Called when an invitation was claimed: from now on this phone is a worker phone. */
export async function rememberWorkerPhone(): Promise<void> { deviceRole.value = 'worker'; await putLocal(db, KEY, 'worker'); }
/** Called by «Αποσύνδεση» on a phone that is not a worker phone. */
export async function rememberSignedOutOwner(): Promise<void> { if (deviceRole.value === 'worker') return; deviceRole.value = 'owner'; await putLocal(db, KEY, 'owner'); }
/** «Αποσύνδεση» signed this phone out but the auth server did not hear it (shown on the sign-in screen). */
export const signOutNotReached = signal(false);
