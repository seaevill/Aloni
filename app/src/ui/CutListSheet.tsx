import { lang, t, formatDateTime } from '../i18n';
import { formatCrates } from '../i18n/format';
import { CATALOG, cropName } from '../crops/catalog';
import { cutListToday, freeCount, type CutListCrop } from '../orders/cutlist';
import { tomorrowBoard, cutTodayBySlug } from '../orders/tomorrow';
import { athensToday } from '../plantings/planting';
import { instantOf } from '../spray/time';
import { cutToday } from '../summary/cutlist';
import { reiByParcel, reiToday } from '../summary/rei';
import type { ComponentChildren } from 'preact';
import type { Row } from '../db/schema';
import { DetailSheet } from './ds';
import { Icon } from './icons/Icon';
import { reiWhen } from './ReiLines';
import { nameOf, retry } from './screens';
import type { SheetProps } from './sheets';
import { ErrorState } from './states';
import { useLoadsData } from './LoadsBoard';
import { anyFailed, useRows } from './useRows';

// ar-1a: «Κοπή σήμερα». One card per crop ordered TODAY: «Να κοπούν σήμερα: N» (ordered − cut today, orders.cutlist) with the two numbers it comes from, then the plantings that are free to cut.
// Plantings in a waiting period or with an unknown one are listed in ONE separate part below («δεν μετρούν») and are never part of any «free» line (QA P0-2). Owner only (OWNER_SHEETS). No total across crops, no cut decision: the app reports, the farmer decides.
const live = (r: Row[] | null): Row[] => (r ?? []).filter((x) => !x.deleted_at);
const cropLabel = (slug: string): string => { const c = CATALOG.find((x) => x.slug === slug); return c ? cropName(c, lang.value) : slug; };

export function CutListSheet({ close }: SheetProps) {
  const crops = useRows('crops'); const parcels = useRows('parcels'); const plantings = useRows('plantings'); const links = useRows('job_plantings'); const sprays = useRows('job_spray'); const labels = useRows('label_uses'); const harvests = useRows('job_harvest');
  const data = useLoadsData();
  const unreadable = anyFailed(crops, plantings, links, sprays, labels);   // hata-129/130: a table that could not be read is an answer («unknown»), never an empty list
  const ready = data !== undefined && (unreadable || (crops.rows && plantings.rows && links.rows && sprays.rows && labels.rows)) && (harvests.rows || harvests.failed) && (parcels.rows || parcels.failed);
  if (!ready) return null;
  const heading = t('cut.today');
  const frame = (body: ComponentChildren) => <DetailSheet heading={heading} icon={<Icon name="sickle" />} onClose={close} testid="sheet-cutlist">{body}</DetailSheet>;
  if (harvests.failed) return frame(<ErrorState onRetry={retry} />);   // hata-137: the cut numbers come from job_harvest; unread, they are not drawn as 0
  if (!data.orders?.days) return frame(<p class="muted" data-testid="cutlist-noimport">{t('tomorrow.noimport')}</p>);
  const now = new Date(); const today = athensToday(now) ?? ''; const at = instantOf(now) ?? '';
  const board = tomorrowBoard(data.orders, data.map, today);
  const reiLines = reiToday(live(parcels.rows), at, today, plantings.rows ?? [], links.rows ?? [], sprays.rows ?? [], labels.rows ?? [], unreadable || parcels.failed);
  const ct = cutToday(live(parcels.rows), live(plantings.rows), links.rows ?? [], sprays.rows ?? [], (id) => nameOf((crops.rows ?? []).find((c) => c.id === id) ?? {}), at, labels.rows ?? [], reiByParcel(reiLines), unreadable);
  const slugOf = (cropId: string): string => String((crops.rows ?? []).find((c) => c.id === cropId)?.slug ?? '');
  const list = cutListToday(board.ordered, cutTodayBySlug(today, harvests.rows ?? [], plantings.rows ?? [], crops.rows ?? []), ct.lines, slugOf, unreadable)
    .sort((a, b) => cropLabel(a.slug).localeCompare(cropLabel(b.slug), lang.value));
  const held = list.flatMap((r) => [...r.waiting, ...r.unknown].map((l) => ({ l, slug: r.slug })));
  return frame(
    <section data-testid="cutlist">
      {list.length === 0 && <p class="muted" data-testid="cutlist-none">{board.unmapped > 0 ? t('orders.unmapped', { n: board.unmapped }) : t('loads.none.today')}</p>}
      {list.map((r) => <CropCard key={r.slug} r={r} />)}
      {list.length > 0 && board.unmapped > 0 && <p class="muted" data-testid="cutlist-unmapped">{t('tomorrow.unmapped', { n: board.unmapped })}</p>}
      {held.length > 0 && (
        <section data-testid="cutlist-held">
          <h3>{t('cutlist.held')}</h3>
          {held.map(({ l, slug }) => (
            <div class="card" key={l.id} data-testid="cutlist-held-row" data-state={l.state === 'unknown' ? 'unknown' : 'from'}>
              <strong>{cropLabel(slug)}</strong> <span class="muted">{l.parcel}</span>
              <small>{l.state === 'unknown' ? t('cut.line.unknown') : l.rei ? reiWhen(l.rei, t) : t('cut.line.from', { d: formatDateTime(l.at) })}</small>
            </div>
          ))}
        </section>
      )}
    </section>,
  );
}

const names = (r: CutListCrop): string => r.free.map((l) => l.parcel).join(' · ');
/** One crop of today: what is still to cut and the plantings that are free. Held and unknown ones are not here (they sit in the part below). */
function CropCard({ r }: { r: CutListCrop }) {
  const free = freeCount(r);
  return (
    <div class="card" data-testid="cutlist-row" data-slug={r.slug}>
      <div class="field-head"><strong>{cropLabel(r.slug)}</strong></div>
      <p data-testid="cutlist-tocut"><strong>{t('cutlist.tocut', { n: formatCrates(r.toCut) })}</strong></p>
      <small data-testid="cutlist-facts">{t('cutlist.facts', { o: formatCrates(r.ordered), c: formatCrates(r.cutToday) })}</small>
      {free === undefined && <small data-testid="cutlist-free">{t('cutlist.free', { list: t('value.unknown') })}</small>}
      {free === 0 && <small data-testid="cutlist-nofree">{t('cutlist.nofree')}</small>}
      {free !== undefined && free > 0 && <small data-testid="cutlist-free">{t('cutlist.free', { list: names(r) })}</small>}
    </div>
  );
}
