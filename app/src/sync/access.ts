// hata-93 (second audit S-07): the server no longer lets this account into the farm (an archived worker: farm_members.active = false, migration 0043). Sync for that farm STOPS and the phone says so.
// Nothing is deleted here: unsent records stay `pending` on the phone, and the farm's data stays too (wiping it is the owner's decision, not this file's).
import { signal } from '@preact/signals';
import type { AppDB } from '../db/schema';
import { putLocal } from '../repo';

/** The farm this phone was shut out of (device-local setting, so a reload keeps it); undefined = no such farm. */
export const noAccessFarm = signal<string | undefined>(undefined);
export const NO_ACCESS_KEY = 'sync_no_access';

export class NoAccessError extends Error {
  constructor(readonly farm: string) { super('this account is no longer a member of the farm'); this.name = 'NoAccessError'; }
}

/** The ONLY answers that can mean «not a member»: apply_ops/pull never raise for it; row-level security hides rows (an update finds none: no_data_found/P0002) or refuses them (42501). Both also happen for an ordinary refusal, so the signal only
 * asks the server one more question (`Transport.membership`); it never decides alone. */
export const MEMBERSHIP_SUSPECT_CODES: ReadonlySet<string> = new Set(['42501', 'P0002']);
export const suspectsMembership = (code: string | undefined): boolean => code !== undefined && MEMBERSHIP_SUSPECT_CODES.has(code);

export async function loadNoAccess(db: AppDB): Promise<void> { const v = (await db.settings.get(NO_ACCESS_KEY))?.value; noAccessFarm.value = typeof v === 'string' && v !== '' ? v : undefined; }
export async function setNoAccess(db: AppDB, farm: string): Promise<void> { await putLocal(db, NO_ACCESS_KEY, farm); noAccessFarm.value = farm; }
export async function clearNoAccess(db: AppDB): Promise<void> { await putLocal(db, NO_ACCESS_KEY, ''); noAccessFarm.value = undefined; }
