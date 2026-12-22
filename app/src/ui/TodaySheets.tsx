import { TargetBlock } from './TargetBlock';
import { formatDate, t, tn } from '../i18n';
import { formatArea, formatQty } from '../i18n/format';
import { cropSummary, harvestTable, type HarvestLine } from '../summary/drill';
import { cutToday, cutFreeWhy } from '../summary/cutlist';
import { reiByParcel, reiToday } from '../summary/rei';
import { dayOf } from '../summary/today';
import { instantOf } from '../spray/time';
import { athensToday } from '../plantings/planting';
import { StatTile } from './ds/DataViz';
import { CropIcon } from './illustrations/crops/CropIcon';
import { Icon } from './icons/Icon';
import { DetailSheet, SheetFact } from './ds/DetailSheet';
import { ListRow } from './ds/Surfaces';
import { nameOf, retry } from './screens';
import { ErrorState } from './states';
import { cutRequest, openSheet, openSheetFrom } from './nav';
import { CutRow } from './Today';
import { runningSince, waitRing } from '../summary/wait';
import { openCropSheet } from './TodaySheetsLazy';
import type { SheetProps } from './sheets';
import { anyFailed, useRows, type Rows } from './useRows';
import type { Row } from '../db/schema';

// Σήμερα drill-downs (docs/plan/bora-feedback-2026-11-21.md §1): every number or card opens a sheet that says where it comes from. Unknown is written WITH its reason, never blank and never 0.
const live = (r: Row[] | null): Row[] => (r ?? []).filter((x) => !x.deleted_at);
/** lp-9: a table nobody has read yet is not an empty table. Until every read has answered (or failed); a FAILED table is never drawn as «none»: the sheet shows the error band (`Bad`) instead of its «none» line, the sheet says «loading», never «none». */
const answered = (...qs: readonly Rows[]): boolean => qs.every((q) => q.rows !== null || q.failed);
const Bad = () => <div data-testid="sheet-unreadable-read"><ErrorState onRetry={retry} /></div>;
const Loading = () => <p class="ds-muted" role="status" data-testid="sheet-loading">{t('ui.loading')}</p>;
const cropRowOf = (crops: Row[] | null, slug: string | undefined): Row | undefined => (slug === undefined ? undefined : (crops ?? []).find((c) => c.slug === slug));

/** «Κλούβες 7 / 28 ημ.»: the logged harvests that add up to the number, newest first; counts nobody can read are listed apart. */
export function CratesSheet({ id, close }: SheetProps) {
  const harvests = useRows('job_harvest'); const plantings = useRows('plantings'); const parcels = useRows('parcels'); const crops = useRows('crops');
  const days = id === '28' ? 28 : 7; const bad = anyFailed(harvests, plantings, parcels, crops);   // lp-9 (round 2): a total drawn from a table nobody could read is not «nothing was cut»: the error band, no total, no rows, no «none» line
  const loaded = [harvests, plantings, parcels, crops].every((r) => r.rows !== null || r.failed);   // hata-78: until the rows are in, the sheet says nothing about them (it used to claim «unknown, not zero» for a frame)
  const tbl = harvestTable(harvests.rows ?? [], plantings.rows ?? [], parcels.rows ?? [], crops.rows ?? [], new Date().toISOString(), days);
  const line = (l: HarvestLine) => {
    const crop = cropRowOf(crops.rows, l.crop);
    return <ListRow key={l.id} heading={crop ? nameOf(crop) : t('ui.unknown')} meta={`${formatDate(dayOf(l.at))} · ${l.parcel ?? t('ui.unknown')}`} trailing={<strong>{l.crates === undefined ? t('ui.unknown') : formatQty(l.crates)}</strong>} onClick={crop ? () => openCropSheet(crop.id) : undefined} />;
  };
  return (
    <DetailSheet heading={t(days === 28 ? 'ui.sheet.crates28' : 'ui.sheet.crates7')} icon={<Icon name="crate" />} onClose={close} testid="sheet-crates">
      {!loaded && <Loading />}
      {loaded && <StatTile caption={t('ui.sheet.crates.total')} value={bad || tbl.total === undefined ? undefined : formatQty(tbl.total)} />}
      {bad && <Bad />}
      {loaded && !bad && tbl.total === undefined && <p class="ds-muted" data-testid="sheet-why">{t('ui.sheet.crates.none')}</p>}
      {loaded && !bad && tbl.rows.map(line)}
      {loaded && !bad && tbl.unreadable.length > 0 && <p class="ds-muted" data-testid="sheet-unreadable">{t('ui.sheet.crates.unreadable', { n: formatQty(tbl.unreadable.length) })}</p>}
      {loaded && !bad && tbl.unreadable.map(line)}
      {days === 7 && <ListRow heading={t('ui.sheet.crates28')} onClick={() => openSheet('crates', '28')} testid="crates-28-open" />}
    </DetailSheet>
  );
}

/** «Χωράφια N»: the parcels, with the area exactly as typed. */
export function ParcelsSheet({ close }: SheetProps) {
  const parcels = useRows('parcels');
  const list = live(parcels.rows); const loaded = answered(parcels); const bad = parcels.failed;
  return (
    <DetailSheet heading={t('ui.sheet.parcels')} icon={<Icon name="parcels" />} onClose={close} testid="sheet-parcels">
      {!loaded && <Loading />}
      {bad && <Bad />}
      {loaded && !bad && list.length === 0 && <p class="ds-muted" data-testid="sheet-why">{t('ui.sheet.parcels.none')}</p>}
      {list.map((p) => <ListRow key={String(p.id)} heading={nameOf(p)} meta={typeof p.area_str === 'string' && p.area_str !== '' ? formatArea(p.area_str) : t('ui.sheet.area.unknown')} onClick={() => openSheet('parcel', String(p.id))} />)}   {/* hata-47: a row you can tap opens the field's sheet */}
    </DetailSheet>
  );
}

/** «Καλλιέργειες N»: the crops with plantings (or, in the Demo, the crops of the farm), with how many plantings each has. */
export function CropsSheet({ close }: SheetProps) {
  const crops = useRows('crops'); const plantings = useRows('plantings');
  const list = live(crops.rows).filter((c) => live(plantings.rows).some((p) => p.crop_id === c.id) || live(plantings.rows).length === 0);
  const loaded = answered(crops, plantings); const bad = anyFailed(crops, plantings);
  return (
    <DetailSheet heading={t('ui.sheet.crops')} icon={<Icon name="crops" />} onClose={close} testid="sheet-crops">
      {!loaded && <Loading />}
      {bad && <Bad />}
      {loaded && !bad && list.length === 0 && <p class="ds-muted" data-testid="sheet-why">{t('ui.sheet.crops.none')}</p>}
      {list.map((c) => <ListRow key={String(c.id)} heading={nameOf(c)} meta={t('ui.sheet.crops.plantings', { n: formatQty(live(plantings.rows).filter((p) => p.crop_id === c.id).length) })} icon={<CropIcon slug={String(c.slug)} size="calc(var(--tile) - var(--sp-16))" />} onClick={() => openCropSheet(c.id)} />)}
    </DetailSheet>
  );
}

/** «Κοπή σήμερα» / «Χωράφια χωρίς αναμονή»: which plantings are free, which wait (until when) and which are unknown (why). Same rule as the harvest gate. */
export function CutSheet({ close }: SheetProps) {
  const parcels = useRows('parcels'); const plantings = useRows('plantings'); const crops = useRows('crops'); const links = useRows('job_plantings'); const sprays = useRows('job_spray'); const labels = useRows('label_uses');
  const now = instantOf(new Date()) ?? '';
  const unreadable = anyFailed(crops, plantings, links, sprays, labels);   // hata-130
  const reiLines = reiToday(live(parcels.rows), now, athensToday(new Date()) ?? '', plantings.rows ?? [], links.rows ?? [], sprays.rows ?? [], labels.rows ?? [], unreadable || parcels.failed);
  const ct = cutToday(live(parcels.rows), live(plantings.rows), links.rows ?? [], sprays.rows ?? [], (id) => nameOf((crops.rows ?? []).find((c) => c.id === id) ?? {}), now, labels.rows ?? [], reiByParcel(reiLines), unreadable);
  const free = ct.lines.filter((l) => l.state === 'free' && !l.rei); const reiHeld = ct.lines.filter((l) => l.state === 'free' && l.rei);
  const wait = ct.lines.filter((l) => l.state === 'from'); const unknown = ct.lines.filter((l) => l.state === 'unknown');   // hata-50: a free planting on a field with a re-entry line is listed under the re-entry heading, not «Χωρίς αναμονή»
  const harvests = useRows('job_harvest');
  const loaded = answered(parcels, plantings, crops, links, sprays, labels, harvests); const bad = unreadable || parcels.failed;
  const rings = new Map(wait.map((l) => { const since = runningSince(l.id, now, links.rows ?? [], sprays.rows ?? [], plantings.rows ?? [], labels.rows ?? []); return [l.id, since === undefined ? undefined : waitRing(since, l.at, now)] as const; }));
  const held = [...reiHeld, ...wait, ...unknown];   // the same rows as Σήμερα's fold; its count, source line and «no planting» line are said here too
  const empty = `${ct.noPlanting.map((p) => nameOf(p)).join(' · ')}: ${t('cut.none')}`;
  // rk-1 (4a): only a FREE planting records a cut from here (CutRow gives no button to a waiting, unknown or re-entry row), and none when a table could not be read
  const onCut = bad ? undefined : (id: string) => { close(); cutRequest.value = id; };
  const group = (head: string, why: string, rows: typeof ct.lines, note?: preact.ComponentChildren) => loaded && rows.length > 0 && (
    <section data-testid="sheet-group">
      <h3>{head}</h3>{why !== '' && <p class="ds-muted">{why}</p>}{note}
      {rows.map((l) => <CutRow key={l.id} l={l} rings={rings} harvests={harvests.rows ?? []} slug={String((crops.rows ?? []).find((c) => c.id === l.cropId)?.slug ?? '')} onCut={onCut} cutTestId="sheet-cut-harvest" />)}
    </section>
  );
  return (
    <DetailSheet heading={t('ui.sheet.cut')} icon={<Icon name="sickle" />} onClose={close} testid="sheet-cut">
      {!loaded && <Loading />}
      {(bad || harvests.failed) && <Bad />}   {/* lp-9: an unread harvest log takes the «last cut» lines away; say so. It is no part of the gate, so «Κοπή» stays */}
      {loaded && !bad && ct.lines.length === 0 && <p class="ds-muted" data-testid="sheet-why">{t('ui.sheet.cut.none')}</p>}
      {group(t('ui.sheet.cut.free'), cutFreeWhy(free) ? t('ui.sheet.cut.free.why') : '', free)}
      {loaded && held.length > 0 && <p data-testid="today-held"><span class={wait.length + reiHeld.length > 0 ? 'badge blocked' : 'badge unsigned'}>{tn('ui.today.holdUnknown', held.length)}</span></p>}
      {group(t('rei.today.aria'), '', reiHeld)}
      {group(t('ui.sheet.cut.wait'), t('ui.sheet.cut.wait.why'), wait, wait.some((l) => l.source !== 'manual') && <small class="ds-muted" data-testid="cut-source">{t('cut.source.label')}</small>)}
      {group(t('ui.sheet.cut.unknown'), t('ui.sheet.cut.unknown.why'), unknown)}
      {loaded && !parcels.failed && !plantings.failed && ct.noPlanting.length > 0 && <p class="ds-muted" data-testid="cut-empty">{empty}</p>}
    </DetailSheet>
  );
}

/** One crop: its plantings with their parcels and typed areas, the crates logged today and in all, and the season target (only if the owner entered one; else the reason). */
export function CropSheet({ id, close }: SheetProps) {
  const crops = useRows('crops'); const plantings = useRows('plantings'); const parcels = useRows('parcels'); const harvests = useRows('job_harvest');
  const crop = (crops.rows ?? []).find((c) => c.id === id);
  if (!crops.rows) return null;
  if (!crop) return <DetailSheet heading={t('ui.sheet.notfound.head')} onClose={close} testid="sheet-notfound"><p class="ds-muted">{t('ui.sheet.notfound.body')}</p></DetailSheet>;
  const loaded = answered(plantings, parcels, harvests); const bad = anyFailed(plantings, parcels, harvests);
  const s = cropSummary(id, plantings.rows ?? [], parcels.rows ?? [], harvests.rows ?? [], new Date().toISOString());
  return (
    <DetailSheet heading={nameOf(crop)} icon={<CropIcon slug={String(crop.slug)} size="calc(var(--tile) - var(--sp-16))" />} onClose={close} testid="sheet-crop">
      {!loaded && <Loading />}
      {loaded && <SheetFact name={t('ui.sheet.crop.today')} value={bad || s.today === undefined ? undefined : formatQty(s.today)} unknown={bad ? t('ui.unknown') : t('ui.sheet.crop.today.none')} />}
      {loaded && <SheetFact name={t('ui.sheet.crop.logged')} value={bad || s.logged === undefined ? undefined : formatQty(s.logged)} unknown={bad ? t('ui.unknown') : t('ui.sheet.crop.logged.none')} />}
      <TargetBlock cropId={id} />
      <h3>{t('ui.sheet.crop.plantings')}</h3>
      {bad && <Bad />}
      {loaded && !bad && s.plantings.length === 0 && <p class="ds-muted" data-testid="sheet-why">{t('ui.sheet.crop.plantings.none')}</p>}
      {loaded && !bad && s.plantings.map((p) => <ListRow key={p.id} heading={p.parcel === '' ? t('ui.unknown') : p.parcel} meta={p.area === '' ? t('ui.sheet.area.unknown') : formatArea(p.area)} onClick={() => openSheetFrom('planting', p.id, { kind: 'crop', id })} />)}   {/* hata-46: a row you can tap opens the planting sheet */}
    </DetailSheet>
  );
}
import './TodayB';   // Σήμερα preview B: loaded with this chunk, it starts itself only when the address has ?today=b (the first-load budget has no room for a hook in Today.tsx)
