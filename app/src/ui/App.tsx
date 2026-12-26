import { t, type I18nKey } from '../i18n';
import { Icon, type IconName } from './icons/Icon';
import { Parcels, Today } from './screens';
import { Stock } from './Stock';
import { BackupBanner } from './Backup';
import { More } from './More';
import { lazyScreen } from './lazyScreen';
import './StoreStock';      // registers the «store» sheet: an address that reloads on it must find it before the lazy tab has loaded
import { RejectedList } from './Rejected';
import { ErrorState, SyncChip } from './states';
import { closeSheet, hashOf, parseHash, sheet, tab, workerView, type FarmKey, type Tab } from './nav';
import { SheetHost } from './ds/SheetHost';
import './WhatsNewSheet';
import { WorkerApp } from './WorkerApp';
import { DemoRibbon } from './DemoRibbon';
import { UpdateBar } from './UpdateBar';
import { LeaveBar } from './LeaveBar';
import { guarding, leaveAsk, tabReset } from './backstack';
import { typed } from '../pwa/update';
import { docTitle, sectionKey, setDocTitle } from '../pwa/title';
import { Toast } from './Toast';
import { fitTabs } from './tabFit';
import { DemoLoadedLive } from './demoAction';
import { Onboarding, useOnboarding } from './Onboarding';
import { AUTH_ENABLED, DEMO_FARM_ID } from '../config';
import { session } from '../auth/gotrue';
import { deviceRole, deviceRoleLoaded, loadDeviceRole } from '../auth/role';
import { SignIn } from './SignInLazy';
import { NoAccess } from './NoAccessLazy';
import { noAccessFarm } from '../sync/access';
import { useRows } from './useRows';
import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { settled } from './settle';
import { activeFarm, bootFailed, db, initDb, realFarmId } from '../db';
import { putLocal } from '../repo';

const WORKER_VIEW_READ_MS = 1500;      // how long the stored worker view may take to read before the owner screen shows anyway

// Αποθήκη is not in the bar any more (is-7): it opens from Άλλα. It stays a routable tab («#/own/stock», saved state), shown under Άλλα.
// Keys are spelled out as literals so the i18n key test can see them (no dynamic t(`tab.${id}`)).
const TABS: Array<{ id: Tab; icon: IconName; label: I18nKey }> = [
  { id: 'today', icon: 'today', label: 'tab.today' },
  { id: 'crops', icon: 'crops', label: 'ui.tab.crops' },
  { id: 'parcels', icon: 'parcels', label: 'tab.parcels' },
  { id: 'orders', icon: 'crate', label: 'ui.tab.orders' },
  { id: 'more', icon: 'more', label: 'tab.more' },
];

// Παραγγελίες is the fifth owner tab (dv-11); its screen is a separate chunk, imported right after the first screen like the other lazy screens.
const OrdersTab = lazyScreen(() => import('./OrdersTab').then((m) => m.OrdersTab));

// hata-108: the Φυτά tab screen (with its detail, calendar, pace and guide, ≈9 kB gz) is the same: out of the first load, imported right after the first screen, precached, and a failed fetch shows the retry button.
const Crops = lazyScreen(() => import('./Crops').then((m) => m.Crops));

/** hata-139: the phone's own tables could not be read at start-up, so which farm (and which role) was open is not known. Nothing is drawn but the error band: no farm is guessed, no record can be made, and nothing is written. */
export function App() {
  return bootFailed.value ? <main data-testid="boot-failed"><ErrorState onRetry={() => void initDb()} /></main> : <AppReady />;
}

function AppReady() {
  const screen = { today: Today, crops: Crops, parcels: Parcels, orders: OrdersTab, stock: Stock, more: More }[tab.value];
  const Screen = screen;
  // the worker view survives a reload: the roster worker being shown is kept on THIS phone (a device-local setting, never synced)
  const [workerViewRead, setWorkerViewRead] = useState(false);   // the stored worker view is read first: a reload on a worker phone never flashes an owner screen or an owner sheet from the address
  const [workerViewUnknown, setWorkerViewUnknown] = useState(false);   // hata-145: the stored worker view could not be read (refused, or no answer in time): which screen this phone is for is NOT known
  const readWorkerView = (): void => {
    let ok = false;
    void settled(db.settings.get('worker_view').then((r) => { const v = r?.value as { id?: unknown; farm?: unknown } | null | undefined; if (v && typeof v.id === 'string' && typeof v.farm === 'string' && workerView.value === undefined) { activeFarm.value = v.farm; workerView.value = v.id; } ok = true; setWorkerViewUnknown(false); setWorkerViewRead(true); }), WORKER_VIEW_READ_MS).then(() => { if (!ok) setWorkerViewUnknown(true); setWorkerViewRead(true); });   // an answer that comes late still counts
  };
  useEffect(readWorkerView, []);
  // hata-145: nothing is written to «worker_view» before it has been read, and start-up never erases it. Only a change of THIS session writes: turning the view on (the Demo toggle) stores it, turning it off (the owner, «Έξοδος») stores null.
  const viewSeen = useRef<string | undefined>(undefined);
  useEffect(() => {
    if (!workerViewRead) return;
    const v = workerView.value; const was = viewSeen.current; viewSeen.current = v;
    if (v !== undefined) { if (v !== was) void putLocal(db, 'worker_view', { id: v, farm: activeFarm.value }); } else if (was !== undefined) void putLocal(db, 'worker_view', null);
  }, [workerView.value, workerViewRead]);
  useEffect(() => {      // the address and the device-only «ui_state» follow the farm and the tab (T7)
    const farm: FarmKey = activeFarm.value === DEMO_FARM_ID ? 'demo' : 'own';
    const next = hashOf(farm, tab.value, sheet.value);
    if (next !== location.hash) history.replaceState(history.state, '', next);      // only when the address is wrong: WebKit refuses more than 100 history writes in 30 s (SecurityError), and text-200 makes exactly that many
    void putLocal(db, 'ui_state', { farm, tab: tab.value });
  }, [activeFarm.value, tab.value, sheet.value]);
  useEffect(() => {      // hata-100: a screen that leaves hands its history entry back with history.back(), which lands later on the entry UNDER it, still addressed with the farm and tab of the moment it opened.
    const follow = (): void => {      // The address of the entry the traversal landed on is made to name the farm and the tab that are open now (its sheet part stays as it is: backstack.ts and nav.ts own that).
      const farm: FarmKey = activeFarm.value === DEMO_FARM_ID ? 'demo' : 'own';
      const at = parseHash(location.hash);
      const next = hashOf(farm, tab.value, at?.sheet);
      if (at && next !== location.hash) history.replaceState(history.state, '', next);
    };
    window.addEventListener('popstate', follow);
    return () => window.removeEventListener('popstate', follow);
  }, []);
  /** A tab tap with something typed asks first, like the Back gesture: nothing typed is lost silently. */
  const goTab = (id: typeof tab.value) => {
    const go = () => { leaveAsk.value = undefined; if (tab.value === id) tabReset.value++; else tab.value = id; };
    if (typed.value && guarding.value > 0) { leaveAsk.value = { stay: () => { leaveAsk.value = undefined; }, go }; return; }
    go();
  };
  useEffect(() => { void loadDeviceRole(); }, []);
  // hata-115 (safety rule 4): a farm switch with a screen open (the «Αναίρεση» of «Διαγραφή επίδειξης» switches to the Demo from ANY screen) must not carry a draft into the new farm: the open sheet closes (through closeSheet, which
  // hands its history entry back like any close) and the screen is built again below (`key`), so nothing typed under the old farm is ever saved under the new one. Not before the stored worker view is read: that read sets the farm at start-up.
  const farmSeen = useRef<string | undefined>(undefined);
  useLayoutEffect(() => {
    if (!workerViewRead) return;
    const was = farmSeen.current; farmSeen.current = activeFarm.value;
    if (was !== undefined && was !== activeFarm.value && sheet.value !== undefined) closeSheet();
  }, [activeFarm.value, workerViewRead]);
  const [onboarding, endOnboarding] = useOnboarding();
  const roster = useRows('workers');
  const isWorkerAccount = AUTH_ENABLED && !!session.value && !!roster.rows?.some((w) => !w.deleted_at && w.user_id === session.value?.user_id); // a roster worker's own account: no owner screens
  const signedOut = AUTH_ENABLED && deviceRoleLoaded.value && (deviceRole.value === 'worker' ? !isWorkerAccount : deviceRole.value === 'owner' && !session.value && activeFarm.value !== DEMO_FARM_ID);
  const title = docTitle(!workerViewRead || signedOut || onboarding ? undefined : sectionKey(tab.value, isWorkerAccount || workerView.value !== undefined));      // dt-9: one title per screen, set here only
  useEffect(() => setDocTitle(title), [title]);
  if (!workerViewRead || (AUTH_ENABLED && !deviceRoleLoaded.value)) return null;     // the stored role is read first: a worker phone never flashes the owner screens
  // an OWNER phone that signed out («Αποσύνδεση», hata-74) is the same: sign-in screen only (the Demo farm stays open: no real data). A WORKER phone (it claimed an invitation) is never the owner app: signed in as a roster worker = her screens, anything else (session gone, removed from the roster) = the sign-in screen only
  if (signedOut) return <><UpdateBar /><main data-testid="worker-signedout"><SignIn /></main><Toast /></>;
  if (noAccessFarm.value !== undefined && noAccessFarm.value === realFarmId.value && activeFarm.value !== DEMO_FARM_ID) return <><UpdateBar /><NoAccess /></>;   // hata-93: the server closed this account's membership; the Demo farm is never affected
  if (isWorkerAccount || workerView.value !== undefined) return <><UpdateBar /><WorkerApp /><SheetHost forWorker /><Toast /></>;
  if (workerViewUnknown) return <main data-testid="worker-view-unknown"><ErrorState onRetry={readWorkerView} /></main>;   // hata-145: unknown is not the owner: a phone that may be a worker's shows no owner screen until its stored view has been read (the retry band, like hata-139)
  if (onboarding) return <main><Onboarding done={endOnboarding} /></main>;   // owner first run only: never reached by the worker route above
  return (
    <>
      <main><UpdateBar /><LeaveBar /><DemoRibbon unlessBar /><SyncChip unlessBar /><RejectedList /><BackupBanner /><Screen key={tab.value === 'more' ? 'more' : activeFarm.value} /></main>
      <Toast />
      <DemoLoadedLive />
      <SheetHost />
      <nav class="tabs" aria-label={t('nav.main')} ref={fitTabs}>
        <i class="rem-probe" aria-hidden="true" />
        {TABS.map(({ id, icon, label }) => (
          <button key={id} data-tab={id} aria-current={(tab.value === 'stock' ? 'more' : tab.value) === id ? 'page' : undefined} onClick={() => goTab(id)}>
            <span class="ico" aria-hidden="true"><Icon name={icon} /></span>
            <span class="lbl">{t(label)}</span>
          </button>
        ))}
      </nav>
    </>
  );
}
