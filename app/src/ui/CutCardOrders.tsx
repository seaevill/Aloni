import { useEffect, useState } from 'preact/hooks';
import { tn } from '../i18n';
import { formatCrates } from '../i18n/format';
import { athensToday } from '../plantings/planting';
import { cardCrates } from '../summary/cut-card';
import { useLoadsData } from './LoadsBoard';

// rk-1 (4b-5): today's ordered crates on the «Κοπή σήμερα» card (docs/design/hedef-2026-12-14/img/simera.png). Loaded lazily: not part of the first-load JavaScript.
// A short pill on the card's TOP edge, over the button column only: it must not sit over the «no waiting period» note (that note is about the plantings, never about the ordered crates).
export function CutCardOrders() {
  const data = useLoadsData();
  const [, setTick] = useState(Date.now());   // Σήμερα stays open across midnight: «today» must move with the clock, as the loads line does
  useEffect(() => { const id = setInterval(() => setTick(Date.now()), 60_000); return () => clearInterval(id); }, []);
  const total = cardCrates(data?.orders, data?.map ?? {}, athensToday(new Date()) ?? '');
  if (total === undefined) return null;
  return (
    <p class="cut-orders" data-testid="cut-orders">
      <strong data-testid="cut-total">{tn('harvest.count', total, { n: formatCrates(total) })}</strong>
    </p>
  );
}
