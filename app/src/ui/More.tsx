import { useEffect, useState } from 'preact/hooks';
import { useBack } from './backstack';
import { activeFarm } from '../db';
import { APP_NAME_EL, DEMO_FARM_ID } from '../config';
import { BUILD_DATE } from '../version';
import { LANGS, LANG_META, formatDayYear, lang, setLang, t } from '../i18n';

import { AppBar, List, Row } from './ds';
import { Photos } from './Photos';
import { MoreSettings } from './MoreSettings';
import { lazyScreen } from './lazyScreen';
import { openBackup, openRegister, tab, workerView } from './nav';
import { weeklyCopy } from '../content/weekly-report';
import './more-v2.css';

// Opened from Άλλα only, never in a first visit's first seconds: kept out of the first-load JavaScript (warmed after the first screen, see lazyScreen.tsx).
const Orders = lazyScreen(() => import('./Orders').then((m) => m.Orders));
const Customers = lazyScreen(() => import('./Customers').then((m) => m.Customers));
const Register = lazyScreen(() => import('./Register').then((m) => m.Register));
const Info = lazyScreen(() => import('./Info').then((m) => m.Info));
const Workers = lazyScreen(() => import('./Workers').then((m) => m.Workers));
const Money = lazyScreen(() => import('./Money').then((m) => m.Money));
const WeeklyReport = lazyScreen(() => import('./cx/WeeklyReport').then((m) => m.WeeklyReport));

const MENU_ICONS = {
  register: 'M6 3h12v18H6zM9 8h6M9 12h6M9 16h4',
  orders: 'M3 9h18v11H3zM3 9l3-5h12l3 5M8 13v3m4-3v3m4-3v3',
  worker: 'M16 20v-2a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4v2M13 7a3 3 0 1 1-6 0 3 3 0 0 1 6 0zM17 10l2 2 3-4',
  workers: 'M16 20v-2a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4v2M13 7a3 3 0 1 1-6 0 3 3 0 0 1 6 0zM18 4a3 3 0 0 1 0 6m1 4a4 4 0 0 1 2 4v2',
  customers: 'M16 20v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2M14 7a3 3 0 1 1-6 0 3 3 0 0 1 6 0z',
  weekly: 'M4 5h16v15H4zM4 10h16M8 3v4M16 3v4M8 14h3M13 14h3M8 17h3',
  photos: 'M3 5h18v14H3zM3 16l5-5 4 4 3-3 6 5M15 9h1',
  money: 'M3 6h18v12H3zM3 10h18M7 15h3',
  stock: 'M3 7l9-4 9 4v10l-9 4-9-4zM3 7l9 4 9-4M12 11v10',
  settings: 'M4 7h10M18 7h2M4 17h2M10 17h10M16 5v4M8 15v4',
  info: 'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0zM12 11v6m0-10h.01',
};

function MenuIcon({ name }: { name: keyof typeof MENU_ICONS }) {
  return <span class="more-menu-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor"
    stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d={MENU_ICONS[name]} /></svg></span>;
}

export function More() {
  const [view, setView] = useState<'main' | 'info' | 'photos' | 'workers' | 'register' | 'orders' | 'weekly' | 'customers' | 'money' | 'settings'>(openRegister.value ? 'register' : openBackup.value ? 'settings' : 'main');
  useEffect(() => { openRegister.value = false; }, []);
  useEffect(() => { if (openBackup.value) { openBackup.value = false; setView('settings'); } }, [openBackup.value]);
  useBack(view !== 'main', () => setView('main'));
  if (view === 'settings') return <MoreSettings onBack={() => setView('main')} />;
  if (view === 'info') return <Info onBack={() => setView('main')} />;
  if (view === 'weekly') return <WeeklyReport onBack={() => setView('main')} />;
  if (view === 'orders') return <Orders onBack={() => setView('main')} />;
  if (view === 'customers') return <Customers onBack={() => setView('main')} onOrders={() => setView('orders')} />;
  if (view === 'money') return <Money onBack={() => setView('main')} />;
  if (view === 'register') return <Register onBack={() => setView('main')} />;
  if (view === 'workers') return <Workers onBack={() => setView('main')} />;
  if (view === 'photos') return <Photos onBack={() => setView('main')} />;
  return (
    <section class="more-v2">
      <AppBar heading={t('more.title')} />
      <nav class="more-menu" data-testid="more-menu" aria-label={t('more.menu')}>
        <section class="more-group">
          <h2 class="menu-group">{t('ui.more.group.work')}</h2>
          <List>
            <Row testid="open-register" leading={<MenuIcon name="register" />} heading={t('register.open')} onClick={() => setView('register')} />
            <Row testid="open-orders" leading={<MenuIcon name="orders" />} heading={t('orders.open')} onClick={() => setView('orders')} />
            <Row testid="open-stock" leading={<MenuIcon name="stock" />} heading={t('tab.stock')} onClick={() => { tab.value = 'stock'; }} />
            {activeFarm.value === DEMO_FARM_ID && <Row testid="open-worker-view" leading={<MenuIcon name="worker" />} heading={t('more.workerView')} onClick={() => { workerView.value = ''; }} />}
            <Row testid="open-customers" leading={<MenuIcon name="customers" />} heading={t('ui.cust.open')} onClick={() => setView('customers')} />
            <Row testid="open-money" leading={<MenuIcon name="money" />} heading={t('ui.money.open')} onClick={() => setView('money')} />
            <Row testid="open-workers" leading={<MenuIcon name="workers" />} heading={t('workers.open')} onClick={() => setView('workers')} />
          </List>
        </section>
        <section class="more-group">
          <h2 class="menu-group">{t('ui.more.group.reports')}</h2>
          <List>
            <Row testid="open-weekly-report" leading={<MenuIcon name="weekly" />} heading={weeklyCopy[lang.value].title} onClick={() => setView('weekly')} />
            <Row testid="open-photos" leading={<MenuIcon name="photos" />} heading={t('photos.title')} onClick={() => setView('photos')} />
          </List>
        </section>
        <section class="more-group">
          <h2 class="menu-group">{t('ui.more.group.info')}</h2>
          <List>
            <Row testid="open-info" leading={<MenuIcon name="info" />} heading={t('more.info')} onClick={() => setView('info')} />
            <Row testid="open-settings" leading={<MenuIcon name="settings" />} heading={t('more.settings')} onClick={() => setView('settings')} />
          </List>
        </section>
      </nav>

      <h2>{t('more.language')}</h2>
      <div class="seg two">
        {LANGS.map((l) => (
          <button key={l} aria-pressed={lang.value === l} onClick={() => setLang(l)}>{LANG_META[l].label}</button>
        ))}
      </div>
      <p class="muted">{t('more.version', { v: formatDayYear(BUILD_DATE), name: APP_NAME_EL })}</p>
    </section>
  );
}
