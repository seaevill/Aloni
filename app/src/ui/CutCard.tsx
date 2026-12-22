import { athensToday } from '../plantings/planting';
import { cardOrders, unsureCrops } from '../summary/cut-card';
import type { CutLine } from '../summary/cutlist';
import type { ReiLine } from '../summary/rei';
import { CATALOG, cropName } from '../crops/catalog';
import { formatDateTime, lang, t, tn } from '../i18n';
import { formatCrates, formatQty } from '../i18n/format';
import { useLoadsData } from './LoadsBoard';
import { openSheet } from './nav';
import { reiWhen } from './ReiLines';

// rk-1 (4b-2): the first card of Σήμερα, as drawn in docs/design/hedef-2026-12-14/img/simera.png: who and how much (today's orders), what is not sure and why, «Λίστα κοπής» and «Καταγραφή».
// The share «from free fields» of the drawing is not shown: Bora has not said how it is counted.
const cropLabel = (slug: string): string => { const c = CATALOG.find((x) => x.slug === slug); return c ? cropName(c, lang.value) : slug; };

export function CutCard({ lines, rei, slugOf, free, unreadable, onRecord }: { lines: readonly CutLine[]; rei: ReadonlyMap<string, ReiLine>; slugOf: (cropId: string) => string; free: number; unreadable: boolean; onRecord: () => void }) {
  const data = useLoadsData();
  const orders = cardOrders(data?.orders, data?.map ?? {}, athensToday(new Date()) ?? '');
  const why = (l: CutLine): string => {
    const line = l.rei ?? rei.get(l.parcelId);
    const wait = l.state === 'from' ? t('cut.line.from', { d: formatDateTime(l.at) }) : l.state === 'unknown' ? t('cut.line.unknown') : '';
    return `${l.parcel}: ${[wait, line ? reiWhen(line, t) : ''].filter((x) => x !== '').join(', ')}`;
  };
  const unsure = orders ? unsureCrops(orders.ordered, lines, slugOf) : [];
  return (
    <div class="cut-card" data-testid="cut-head" data-fab-yield data-tag={t('cut.today')}>
      <h2 class="sr-only">{t('ui.today.forCut')}</h2>
      {orders && <span class="muted cut-clients" data-testid="cut-clients">{tn('ui.today.customers', orders.clients)}</span>}
      {orders && <h3 class="cut-total" data-testid="cut-total">{tn('ui.today.cutTotal', orders.total, { q: formatCrates(orders.total) })}</h3>}
      {unsure.length > 0 && (
        <p class="cut-unsure" data-testid="cut-unsure" data-fab-keep>
          {unsure.map((u) => `${t('ui.today.unsure', { crop: cropLabel(u.slug), qty: formatCrates(u.qty), why: [...new Set(u.lines.map(why))].join(' · ') })} `)}{t('ui.today.tellClient')}
        </p>
      )}
      <div class="cut-actions">
        <button type="button" class="cut-count" data-testid="num-cut" onClick={() => openSheet('cut', 'today')}><span class="cut-num"><strong>{unreadable ? t('value.unknown') : formatQty(free)}</strong>{!unreadable && <> <span>{tn('ui.today.plantings', free)}</span></>}</span><span class="cut-list">{t('ui.today.cutList')}</span></button>
        <button type="button" class="btn secondary cut-record" data-testid="cut-record" aria-label={t('harvest.add')} onClick={onRecord}>{t('harvest.save')}</button>
      </div>
    </div>
  );
}
