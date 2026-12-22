import type { KlouvesOrders } from '../orders/klouves';
import { dispatchDay } from '../orders/dispatch';
import { tomorrowBoard } from '../orders/tomorrow';
import type { CutLine } from './cutlist';

// rk-1 (4b-2): the numbers of the «Κοπή σήμερα» card. Information only; nothing is decided or estimated here.
export interface CardOrders { clients: number; total: number; ordered: Record<string, number> }

/** What is ordered for `day`; undefined when there is no list or nothing is ordered (never «0»). A customer with a line typed here and one in the import counts once. */
export function cardOrders(orders: KlouvesOrders | undefined, map: Readonly<Record<string, string>>, day: string): CardOrders | undefined {
  const clients = dispatchDay(orders, map, day);
  if (clients.length === 0) return undefined;
  return { clients: new Set(clients.map((c) => c.clientId.replace(/^own:/, ''))).size, total: clients.reduce((a, c) => a + c.total, 0), ordered: tomorrowBoard(orders, map, day).ordered };
}

export interface UnsureCrop { slug: string; qty: number; lines: CutLine[] }
/** Ordered crops of which NO planting is free to cut: every one waits, is unknown or is on a field with a re-entry line. A crop with no planting is not listed (no data to speak from). */
export function unsureCrops(ordered: Readonly<Record<string, number>>, lines: readonly CutLine[], slugOf: (cropId: string) => string): UnsureCrop[] {
  return Object.entries(ordered).sort(([a], [b]) => a.localeCompare(b)).flatMap(([slug, qty]) => {
    const mine = lines.filter((l) => slugOf(l.cropId) === slug);
    return mine.length === 0 || mine.some((l) => l.state === 'free' && !l.rei) ? [] : [{ slug, qty, lines: mine }];
  });
}
