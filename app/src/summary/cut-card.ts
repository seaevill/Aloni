import type { KlouvesOrders } from '../orders/klouves';
import { dispatchDay } from '../orders/dispatch';

// rk-1 (4b-5): the order numbers of the «Κοπή σήμερα» card. Information only; nothing is decided or estimated here.
/** What is ordered for `day`; undefined when there is no list or nothing is ordered (never «0»). A customer with a line typed here and one in the import counts once. */
export function cardOrders(orders: KlouvesOrders | undefined, map: Readonly<Record<string, string>>, day: string): { clients: number; total: number } | undefined {
  const clients = dispatchDay(orders, map, day);
  if (clients.length === 0) return undefined;
  return { clients: new Set(clients.map((c) => c.clientId.replace(/^own:/, ''))).size, total: clients.reduce((a, c) => a + c.total, 0) };
}
