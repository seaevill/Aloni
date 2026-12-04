import { signal } from '@preact/signals';
import { AppDB, type FarmRow } from './schema';
import { migrateLegacyDb } from './legacy';
import { guardAppendOnly, putLocal, refreshPending } from '../repo';
import { APP_NAME, DEMO_FARM_ID } from '../config';
import { t } from '../i18n';
import { commitAllHeld } from '../worker/held';
import { migrateUnkeyedOrders } from '../orders/store';
import { warmLater } from '../ui/lazyScreen';
import { parseHash, savedState, sheet, tab } from '../ui/nav';
import { dbBlocked, dirty, needRefresh } from '../pwa/update';

export const db = new AppDB();
guardAppendOnly(db);
// another tab with a NEWER version wants to upgrade the database: close ours (the update bar says so) / this tab waits for another tab to close
db.on('versionchange', () => { db.close(); needRefresh.value = true; setTimeout(() => { if (!dirty.value) location.reload(); }, 0); });   // a closed database is useless: reload at once unless something was typed (then the bar's button reloads)
db.on('blocked', () => { dbBlocked.value = 'other'; });

export const realFarmId = signal('');
export const activeFarm = signal('');
export const hasDemo = signal(false);
/** true when an old database holding real rows was found and kept (not deleted) */
export const legacyKept = signal(false);
/** bumps after any data change so screens re-query */
export const dataVersion = signal(0);
/** when the last backup file was made (device-local setting) */
export const lastBackupAt = signal<string | undefined>(undefined);

/** hata-139: the start-up could not READ the phone's own tables (settings, farms, outbox…). Which farm was open is then not known, and no farm is guessed: the app shows the error band with «Δοκιμή ξανά» and nothing else
 *  (no record button, no first-run screen) until a start-up read has worked. */
export const bootFailed = signal(false);
let starting: Promise<void> | undefined;
/** Never rejects: a refused read sets `bootFailed`; a later call (the retry button) reads again. One run at a time. */
export function initDb(): Promise<void> {
  starting ??= startDb().then(() => { bootFailed.value = false; }, () => { bootFailed.value = true; }).finally(() => { starting = undefined; });
  return starting;
}

async function startDb(): Promise<void> {
  // hata-141: the very old `aloni-farm` database is NOT needed to know which farm is open. If it cannot be opened/read the app starts anyway (an unreadable old database must not lock the phone in the retry band for ever).
  // Nothing is lost: migrateLegacyDb reads everything first and deletes the old database only as its LAST step (and only when it holds nothing but Demo rows), settings are copied only when missing; the next start tries again.
  try { legacyKept.value = (await migrateLegacyDb(db)).status === 'kept'; } catch { legacyKept.value = false; }
  const real: FarmRow = (await db.farms.filter((f) => !f.is_demo).first()) ?? { id: crypto.randomUUID(), name: APP_NAME, is_demo: false };
  await db.farms.put(real);
  realFarmId.value = real.id;
  activeFarm.value = real.id;
  // hata-141: also not needed to know the farm (the id is given). It copies to the farm's key BEFORE it deletes the old key, so a failure leaves the old key in place and the next start finishes it. A settings table that cannot be read at all still stops the app at the reads below (hata-139).
  await migrateUnkeyedOrders(db, real.id).catch(() => undefined);
  hasDemo.value = !!(await db.farms.get(DEMO_FARM_ID));
  lastBackupAt.value = (await db.settings.get('last_backup_at'))?.value as string | undefined;
  await commitAllHeld(db).catch(() => undefined);      // a worker's action held when the phone was closed (T4)
  const where = parseHash(location.hash) ?? savedState((await db.settings.get('ui_state'))?.value);       // come back to the same farm and tab (T7)
  if (where) { tab.value = where.tab; if (where.farm === 'demo' && hasDemo.value) activeFarm.value = DEMO_FARM_ID; }
  const fromAddress = parseHash(location.hash);
  if (fromAddress?.sheet) sheet.value = fromAddress.sheet;      // a reload or a shared link comes back to the same detail sheet
  await refreshPending(db);
  // Ask the browser not to evict our data (iOS evicts storage of non-installed sites).
  try { await navigator.storage?.persist?.(); } catch { /* ignore */ }
  // Installed to the Home Screen for the first time: ask again (the answer can differ once the app is standalone).
  try { if (matchMedia('(display-mode: standalone)').matches && (await db.settings.get('persist_standalone')) === undefined) { await navigator.storage?.persist?.(); await putLocal(db, 'persist_standalone', true); } } catch { /* ignore */ }
}

// perf (first-load budget): the Demo farm's code (importer, sample rows, guide cases, season) is NOT in the first-load JavaScript. These three entry points keep their names and
// behaviour and fetch `./demo-load` when first used; `warmLater` fetches it right after the first screen (like the lazy screens), so it works offline in the first session too.
const demoCode = () => import('./demo-load');
warmLater(demoCode);
export const loadDemo = async (): Promise<void> => (await demoCode()).loadDemo();
/** The opt-in «full season» Demo (queue item 32): the classic Demo's crops, products and weather, with the season of docs/plan/DEMO-SEASON.md on seven fictional parcels. Demo farm only. */
export const loadDemoSeason = async (): Promise<void> => (await demoCode()).loadDemoSeason();
export const deleteDemo = async (): Promise<void> => (await demoCode()).deleteDemo();

export const farmLabel = (id: string) => (id === DEMO_FARM_ID ? t('farm.demo') : t('farm.real'));
