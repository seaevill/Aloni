import { useState } from 'preact/hooks';
import { t } from '../i18n';
import { formatQty } from '../i18n/format';
import { cratesLogged, cratesPerDay } from '../summary/today';
import type { Row as DbRow } from '../db/schema';
import { useBack } from './backstack';
import { AppBar, List, Row, StatTile } from './ds';
import { BackBar } from './BackBar';
import { Icon } from './icons/Icon';
import { Customers } from './Customers';
import { LoadsSheet } from './LoadsBoard';
import { openSheet } from './nav';
import { Orders } from './Orders';
import { StoreStock } from './StoreStock';
import { useRows } from './useRows';
import './orders-v2.css';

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

/** The pages under the main view. `customers` is the customers screen, the other two open from the rows at the bottom of the main view. */
type View = 'main' | 'customers' | 'neworder' | 'store' | 'klouves';

/** Παραγγελίες (owner, the fifth tab, dv-11; rk-2 redesign). The main view answers «who gets how many crates, today or tomorrow» first: the switch to Πελάτες on top (always in reach), the day per client with its loading marks, then the board of crops (ordered · in store · cut today,
 * what is held or unknown). The harvest in the store with the crates of 7 days, and the Κλούβες import with the per-crop table and the mapping, are two pages one row away at the bottom. Workers never get this tab (nor customer names or prices). */
export function OrdersTab() {
  const [view, setView] = useState<View>('main');
  useBack(view !== 'main', () => setView('main'));
  const harvests = useRows('job_harvest');
  const views = (on: 'send' | 'customers') => (
    <div class="seg orders-views" role="group" aria-label={t('ui.tab.orders')} data-testid="orders-views">
      <button type="button" aria-pressed={on === 'send'} data-testid="orders-view-send" onClick={() => setView('main')}>{t('dispatch.title')}</button>
      <button type="button" aria-pressed={on === 'customers'} data-testid="open-customers" onClick={() => setView('customers')}>{t('ui.cust.open')}</button>
      <button type="button" class="orders-plus" data-testid="orders-new" aria-label={t('ui.cust.neworder')} title={t('ui.cust.neworder')} onClick={() => setView('neworder')}><Icon name="plus" /></button>
    </div>
  );
  if (view === 'customers' || view === 'neworder') return <Customers key={view} startOrdering={view === 'neworder'} onBack={() => setView('main')} onOrders={() => setView('klouves')} head={views('customers')} />;
  if (view === 'store') return <section class="orders-tab" data-testid="orders-tab"><BackBar onBack={() => setView('main')} testId="orders-sub-back" /><StoreStock page />{harvests.rows && <CratesTile harvests={harvests.rows} />}</section>;
  if (view === 'klouves') return <section class="orders-tab" data-testid="orders-tab"><BackBar onBack={() => setView('main')} testId="orders-sub-back" /><Orders part="klouves" /></section>;
  return (
    <section class="orders-tab" data-testid="orders-tab">
      <AppBar heading={t('ui.tab.orders')} />
      {views('send')}
      <Orders part="dispatch" after={<LoadsSheet close={() => undefined} inline />} />
      <List>
        <Row testid="orders-nav-store" leading={<Icon name="stock" />} heading={t('ui.store.title')} onClick={() => setView('store')} />
        <Row testid="orders-nav-klouves" leading={<Icon name="crate" />} heading={t('orders.title')} onClick={() => setView('klouves')} />
      </List>
    </section>
  );
}
