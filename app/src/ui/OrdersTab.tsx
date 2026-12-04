import { useState } from 'preact/hooks';
import { t } from '../i18n';
import { formatQty } from '../i18n/format';
import { cratesLogged, cratesPerDay } from '../summary/today';
import type { Row as DbRow } from '../db/schema';
import { useBack } from './backstack';
import { AppBar, List, Row, StatTile } from './ds';
import { Icon } from './icons/Icon';
import { Customers } from './Customers';
import { LoadsSheet } from './LoadsBoard';
import { openSheet } from './nav';
import { Orders } from './Orders';
import { StoreStock } from './StoreStock';
import { useRows, useSettled } from './useRows';

/** The crates LOGGED in 7 days with a small line of the logged days (moved here from Σήμερα). Nothing here is estimated; the 28-day sheet opens from the 7-day one. */
function CratesTile({ harvests }: { harvests: readonly DbRow[] }) {
  const nowIso = new Date().toISOString();
  const logged = cratesLogged(harvests, nowIso, 7);
  return (
    <section class="today-numbers" data-testid="today-numbers">
      <button type="button" class="today-num" data-testid="today-cut7-big" onClick={() => openSheet('crates', '7')}>
        <StatTile caption={t('ui.today.cut7')} value={logged === undefined ? undefined : formatQty(logged)} bars={cratesPerDay(harvests, nowIso, 7)} barsCaption={t('ui.today.loggedOnly')} />
      </button>
    </section>
  );
}

/** Παραγγελίες (owner, the fifth tab, dv-11): the day's loads (the board, inline) → dispatch per client → the harvest in the store → the crates of 7 days → customers → the Κλούβες import with the available crates. Workers never get this tab (nor customer names or prices). */
export function OrdersTab() {
  const [view, setView] = useState<'main' | 'customers'>('main');
  useBack(view !== 'main', () => setView('main'));
  if (view === 'customers') return <Customers onBack={() => setView('main')} onOrders={() => setView('main')} />;
  return <OrdersMain onCustomers={() => setView('customers')} />;
}

/** hata-146: the blocks arrive from the phone's database in stages and each one pushes the next down (Πελάτες 227 → 2808 px, Αποθήκη rows and the 7-day tile by ~1100 px in ~110 ms: a press that landed on one button had its release on another that slid under the finger, #1113).
 * The body keeps its place but is see-through and `inert` (nothing in it can be pressed or focused) until every reader on screen has read its data; it is shown in one go, with every button already where it stays. Mounted afresh each time the tab (or the list of customers) is left and entered. */
function OrdersMain({ onCustomers }: { onCustomers: () => void }) {
  const harvests = useRows('job_harvest');
  const ready = useSettled();
  const customers = <List><Row testid="open-customers" leading={<Icon name="users" />} heading={t('ui.cust.open')} onClick={onCustomers} /></List>;
  return (
    <section class="orders-tab" data-testid="orders-tab">
      <AppBar heading={t('ui.tab.orders')} />
      <div inert={!ready} class={ready ? undefined : 'orders-pending'} data-testid="orders-body">
        <Orders top={<LoadsSheet close={() => undefined} inline />} afterDispatch={<><StoreStock />{harvests.rows && <CratesTile harvests={harvests.rows} />}{customers}</>} />
      </div>
    </section>
  );
}
