import { useEffect, useState } from 'preact/hooks';
import { dataVersion, db, activeFarm } from '../db';
import { t, tn } from '../i18n';
import { formatCrates, formatQty } from '../i18n/format';
import { loadOrders } from '../orders/store';
import { nextDay, tomorrowBoard } from '../orders/tomorrow';
import { athensToday } from '../plantings/planting';
import { storeStock, type StoreLine } from '../stock/store-stock';
import { loadDestinations } from '../stock/destination';
import { loadOuts, outBySlug } from '../stock/store-out';
import { orderedList } from './LoadsBoard';
import { Chip, CropIcon, DetailSheet, ListRow, SheetFact } from './ds';
import { openSheet } from './nav';
import { nameOf } from './screens';
import { registerSheet, type SheetProps } from './sheets';
import { useRows } from './useRows';

// Αποθήκη → «Συγκομιδή στην αποθήκη»: per crop the crates that the records say went to the STORE, how long the oldest have been there, and what leaves tomorrow. A row opens the split store / direct dispatch / unknown.
// Records without a destination are old: they are listed as «άγνωστο – παλιά καταγραφή» and never added to the store. Information only.
function useHarvestData() {
  const harvests = useRows('job_harvest'); const plantings = useRows('plantings'); const crops = useRows('crops');
  const today = athensToday(new Date()) ?? '';
  const [dest, setDest] = useState<Awaited<ReturnType<typeof loadDestinations>>>({});
  useEffect(() => { void loadDestinations(db, activeFarm.value).then(setDest); }, [activeFarm.value, dataVersion.value]);
  const [outs, setOuts] = useState<Record<string, number>>({});
  useEffect(() => { void loadOuts(db, activeFarm.value).then((o) => setOuts(outBySlug(o))); }, [activeFarm.value, dataVersion.value]);
  const lines = harvests.rows && plantings.rows && crops.rows ? storeStock(today, harvests.rows, plantings.rows, crops.rows, dest, outs) : undefined;
  return { lines, crops: crops.rows ?? [], today };
}

const cropName = (crops: readonly import('../db/schema').Row[], slug: string): string => nameOf(crops.find((c) => c.slug === slug) ?? {}) || slug;
const ageChip = (l: StoreLine) => (l.ageDays === undefined ? null : <span data-testid="store-age"><Chip tone={l.ageDays >= 3 ? 'warn' : 'info'}>{l.ageDays === 0 ? t('ui.store.age.today') : tn('ui.store.age', l.ageDays)}</Chip></span>);

/** `page`: the screen «Συγκομιδή στην αποθήκη» (rk-2) has the title as its page heading (h1, the one a back bar focuses); inside another screen it is a block with an h2. */
export function StoreStock({ page = false }: { page?: boolean } = {}) {
  const { lines, crops, today } = useHarvestData();
  const [tomorrow, setTomorrow] = useState<{ line: string; unmapped?: string } | undefined>(undefined);
  const harvests = useRows('job_harvest');
  const farm = activeFarm.value;
  useEffect(() => {
    let live = true;
    void loadOrders(db, farm).then((o) => {
      if (!live) return;
      if (!o.orders?.days) { setTomorrow({ line: t('ui.store.tomorrow.unknown') }); return; }
      const board = tomorrowBoard(o.orders, o.map, nextDay(today));
      // op-3d (B4): per crop, each with ITS count, never a total across crops (hata-67); a product without a crop link is said as «not counted», never left out (hata-147).
      const list = orderedList(Object.entries(board.ordered).map(([slug, ordered]) => ({ slug, ordered })));
      if (list === '' && board.unmapped > 0) { setTomorrow({ line: t('orders.unmapped', { n: board.unmapped }) }); return; }
      setTomorrow({ line: t('ui.store.tomorrow', { n: list === '' ? formatCrates(Number('0')) : list }), ...(board.unmapped > 0 ? { unmapped: t('tomorrow.unmapped', { n: board.unmapped }) } : {}) });
    }).catch(() => { if (live) setTomorrow({ line: t('ui.store.tomorrow.unknown') }); });
    return () => { live = false; };
  }, [farm, dataVersion.value, crops.length, harvests.rows?.length]);
  const shown = (lines ?? []).filter((l) => l.store > 0);
  return (
    <section data-testid="store-stock">
      {page ? <h1 tabIndex={-1}>{t('ui.store.title')}</h1> : <h2>{t('ui.store.title')}</h2>}
      {lines !== undefined && shown.length === 0 && <p class="muted" data-testid="store-none">{t('ui.store.none')}</p>}
      {shown.map((l) => <ListRow key={l.slug} testid="store-row" icon={<CropIcon slug={l.slug} size="calc(var(--tile) - var(--sp-8))" />} heading={cropName(crops, l.slug)} meta={l.out === 0 ? t('ui.store.crates', { n: formatQty(l.store) }) : l.left < 0 ? t('ui.out.over', { out: formatQty(l.out) }) : t('ui.out.left', { n: formatQty(l.left), out: formatQty(l.out) })} trailing={ageChip(l)} onClick={() => openSheet('store', l.slug)} />)}
      {tomorrow !== undefined && <p class="muted" data-testid="store-tomorrow">{tomorrow.line}</p>}
      {tomorrow?.unmapped !== undefined && <p class="muted" data-testid="store-tomorrow-unmapped">{tomorrow.unmapped}</p>}
      <p class="muted">{t('ui.store.note')}</p>
    </section>
  );
}

function StoreSheet({ id, close }: SheetProps) {
  const { lines, crops } = useHarvestData();
  if (!lines) return null;
  const l = lines.find((x) => x.slug === id);
  if (!l) return <DetailSheet heading={t('ui.sheet.notfound.head')} onClose={close} testid="sheet-notfound"><p class="ds-muted">{t('ui.sheet.notfound.body')}</p></DetailSheet>;
  return (
    <DetailSheet heading={cropName(crops, l.slug)} icon={<CropIcon slug={l.slug} size="calc(var(--tile) - var(--sp-16))" />} onClose={close} testid="store-sheet">
      <span data-testid="store-split-store"><SheetFact name={t('ui.store.title')} value={t('ui.store.split.store', { n: formatQty(l.store) })} /></span>
      <span data-testid="store-split-dispatch"><SheetFact name={t('ui.store.title')} value={t('ui.store.split.dispatch', { n: formatQty(l.dispatch) })} /></span>
      <span data-testid="store-split-unknown"><SheetFact name={t('ui.store.title')} value={t('ui.store.split.unknown', { n: formatQty(l.unknown) })} /></span>
      {l.unreadable > 0 && <p class="ds-muted">{t('ui.store.unreadable', { n: formatQty(l.unreadable) })}</p>}
      <p class="ds-muted">{t('ui.store.note')}</p>
    </DetailSheet>
  );
}
registerSheet('store', StoreSheet);
