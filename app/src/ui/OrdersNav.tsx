import { useEffect, useState } from 'preact/hooks';
import { t } from '../i18n';
import { loadsDay } from './LoadsBoard';

/** op-4: the four blocks of the Παραγγελίες tab, one at a time. Their names are the blocks' own headings (nothing new is written): the day's loads («Αύριο φεύγουν» / «Σήμερα φεύγουν», by the 12:00 switch), «Αποστολή ανά πελάτη»,
 * «Συγκομιδή στην αποθήκη» and «Διαθέσιμες κλούβες» (the Κλούβες import). The row is sticky under the app bar, so the next block is one tap away at any scroll position. */
export const ORDERS_SECTIONS = ['loads', 'dispatch', 'store', 'klouves'] as const;
export type OrdersSection = (typeof ORDERS_SECTIONS)[number];

export function OrdersNav({ section, onPick }: { section: OrdersSection; onPick: (s: OrdersSection) => void }) {
  const [tick, setTick] = useState(Date.now());
  useEffect(() => { const id = setInterval(() => setTick(Date.now()), 60_000); return () => clearInterval(id); }, []);
  const label: Record<OrdersSection, string> = { loads: t(loadsDay(new Date(tick)).isToday ? 'loads.title.today' : 'tomorrow.title'), dispatch: t('dispatch.title'), store: t('ui.store.title'), klouves: t('orders.title') };
  return (
    <div class="filters orders-nav" data-testid="orders-nav" role="group" aria-label={t('ui.tab.orders')}>
      {ORDERS_SECTIONS.map((s) => <button key={s} type="button" class="tag-btn" aria-pressed={section === s} data-testid={`orders-nav-${s}`} onClick={(e) => { onPick(s); (e.currentTarget as HTMLElement).scrollIntoView({ inline: 'nearest', block: 'nearest' }); if (window.scrollY > 0) window.scrollTo(0, 0); }}>{label[s]}</button>)}
    </div>
  );
}
