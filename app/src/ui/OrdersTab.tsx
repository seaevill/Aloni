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
import { OrdersNav, type OrdersSection } from './OrdersNav';
import './orders-tab.css';
import { StoreStock } from './StoreStock';
import { useRows } from './useRows';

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

/** Παραγγελίες (owner, the fifth tab, dv-11): four blocks, ONE shown at a time (op-4): the day's loads (the board, inline) · dispatch per client with the customers row · the crates of 7 days and the harvest in the store · the Κλούβες import with the available crates. Workers never get this tab (nor customer names or prices). */
export function OrdersTab() {
  const [view, setView] = useState<'main' | 'customers'>('main');
  const [section, setSection] = useState<OrdersSection>('loads');
  useBack(view !== 'main', () => setView('main'));
  const harvests = useRows('job_harvest');
  if (view === 'customers') return <Customers onBack={() => setView('main')} onOrders={() => setView('main')} />;
  const customers = <List><Row testid="open-customers" leading={<Icon name="users" />} heading={t('ui.cust.open')} onClick={() => setView('customers')} /></List>;
  return (
    <section class="orders-tab" data-testid="orders-tab">
      <AppBar heading={t('ui.tab.orders')} />
      <OrdersNav section={section} onPick={setSection} />
      <Orders section={section} top={<LoadsSheet close={() => undefined} inline />} customers={customers} store={<>{harvests.rows && <CratesTile harvests={harvests.rows} />}<StoreStock /></>} />
    </section>
  );
}
