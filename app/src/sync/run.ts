// The sync RUNNER: when a sync round happens. It never overlaps itself, never runs offline or signed out, and a failure is remembered (shown, retried later), never thrown
// at the user. Built only when config.SYNC_CONNECTED and AUTH_ENABLED are both on (main.tsx).
import { effect, signal } from '@preact/signals';
import { session } from '../auth/gotrue';
import { pendingOps } from '../repo';
import type { AppDB } from '../db/schema';
import { NoAccessError, clearNoAccess, noAccessFarm, setNoAccess } from './access';
import { syncOnce, type Transport } from './engine';
import type { MediaPut } from './media';

/** The last failure of a round (undefined = the last round worked or none ran yet). Shown as a calm line; the next round retries by itself. */
export const syncError = signal<string | undefined>(undefined);
/** The clock time (ISO) of the last round that really worked in this session; undefined = none yet. The chip shows it; nothing else is claimed. */
export const lastSyncOk = signal<string | undefined>(undefined);

/** True when the same record (or group) has been held by the server's «not now» for STUCK_AFTER rounds in a row (hata-98). The record stays on the phone and is retried every round; the chip says so. */
export const syncStuck = signal(false);

export interface Deps {
  db: AppDB;
  /** undefined = not signed in (nothing to do). */
  transport: () => Promise<Transport | undefined>;
  farm: () => string;
  online: () => boolean;
  /** The photo uploader (live only); undefined = the round sends records only. */
  media?: MediaPut;
  /** Something changed on this phone (rows pulled, ops sent): screens re-read. */
  changed: () => void;
}

export function createRunner(d: Deps): { tick: () => Promise<'skipped' | 'ok' | 'failed'> } {
  let busy = false; let again = false; let lastFarm = d.farm();
  const run = {
    async tick(): Promise<'skipped' | 'ok' | 'failed'> {
      if (busy) { again = true; return 'skipped'; } // asked during a round (a new sign-in, another farm id): one more round follows it
      if (!d.online()) return 'skipped';
      busy = true;
      try {
        const farm = d.farm();
        const tr = farm === '' ? undefined : await d.transport();
        if (farm !== lastFarm) { lastSyncOk.value = undefined; syncStuck.value = false; lastFarm = farm; }      // another farm or sync switched off: the old «last good round» is not this one's
        if (!tr) { lastSyncOk.value = undefined; syncStuck.value = false; return 'skipped'; }                      // signed out or switched off: nothing can be called «works» any more
        if (noAccessFarm.value === farm) {   // hata-93: the server closed this account's membership: nothing is sent or fetched for this farm. One cheap question per round: a re-hire (a new invitation) opens it again by itself.
          if ((await tr.membership?.(farm).catch(() => 'inactive' as const)) !== 'active') return 'skipped';
          await clearNoAccess(d.db); d.changed();
        }
        const r = await syncOnce(d.db, tr, farm, d.media);
        syncError.value = undefined;
        lastSyncOk.value = r.rejected > Number('0') || r.retry !== undefined ? undefined : new Date().toISOString();   // a round where the server REFUSED a record, or held one with a transient «not now» (hata-98), is not a good round
        syncStuck.value = r.stuck;
        if (r.written > 0 || r.sent > 0 || r.rejected > 0 || r.weather || (r.photos !== undefined && r.photos > 0)) d.changed();
        return 'ok';
      } catch (e) {
        if (e instanceof NoAccessError) { await setNoAccess(d.db, e.farm); syncError.value = undefined; lastSyncOk.value = undefined; syncStuck.value = false; d.changed(); return 'skipped'; }   // pending records stay pending
        syncError.value = e instanceof Error ? e.message : 'sync failed';
        return 'failed';
      } finally { busy = false; if (again) { again = false; void run.tick(); } }
    },
  };
  return run;
}

/** Starts the rounds: now, when the phone comes online, when the app comes back to the screen, and every minute. Returns a stop function. */
export function startSync(d: Deps, every: number): () => void {
  const run = createRunner(d);
  const go = () => { void run.tick(); };
  window.addEventListener('online', go);
  const visible = () => { if (document.visibilityState === 'visible') go(); };
  document.addEventListener('visibilitychange', visible);
  const timer = setInterval(go, every);
  // a new sign-in, another farm id, or a new record waiting in the outbox, starts a round at once (the busy guard keeps rounds from overlapping)
  const stopEffect = effect(() => { void session.value; void pendingOps.value; void d.farm(); void noAccessFarm.value; go(); });
  return () => { window.removeEventListener('online', go); document.removeEventListener('visibilitychange', visible); clearInterval(timer); stopEffect(); };
}
