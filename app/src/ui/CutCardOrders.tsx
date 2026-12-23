import { tn } from '../i18n';
import { formatCrates } from '../i18n/format';
import { athensToday } from '../plantings/planting';
import { cardOrders } from '../summary/cut-card';
import { useLoadsData } from './LoadsBoard';

// rk-1 (4b-5): today's ordered crates and customers on the «Κοπή σήμερα» card (docs/design/hedef-2026-12-14/img/simera.png). Loaded lazily: not part of the first-load JavaScript.
// It is a pill on the card's BOTTOM edge: at the top, the «no waiting period» note would read as said about the ordered crates. The drawing's share «from free fields» is not shown (not defined yet).
export function CutCardOrders() {
  const data = useLoadsData();
  const orders = cardOrders(data?.orders, data?.map ?? {}, athensToday(new Date()) ?? '');
  if (!orders) return null;
  return (
    <p class="cut-orders" data-testid="cut-orders">
      <span data-testid="cut-pill"><strong data-testid="cut-total">{tn('harvest.count', orders.total, { n: formatCrates(orders.total) })}</strong>{' · '}<span class="muted" data-testid="cut-clients">{tn('ui.today.customers', orders.clients)}</span></span>
    </p>
  );
}
