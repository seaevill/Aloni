import type { KlouvesOrders } from '../orders/klouves';
import { dispatchDay } from '../orders/dispatch';

// rk-1 (4b-5): the order number of the «Κοπή σήμερα» card. Information only; nothing is decided or estimated here.
/** Crates ordered for `day` (products without a crop link included); undefined when there is no list or nothing is ordered (never «0»). */
export function cardCrates(orders: KlouvesOrders | undefined, map: Readonly<Record<string, string>>, day: string): number | undefined {
  const clients = dispatchDay(orders, map, day);
  return clients.length === 0 ? undefined : clients.reduce((a, c) => a + c.total, 0);
}
