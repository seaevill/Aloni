import { parseWhole } from '@aloni/rules-core';
import { useEffect, useRef, useState } from 'preact/hooks';
import { dataVersion, db, activeFarm } from '../db';
import { formatDate, formatDateTime, t, tn, ts } from '../i18n';
import { formatArea } from '../i18n/format';
import { put, refreshPending } from '../repo';
import { saveDestination, type Destination } from '../stock/destination';
import { serverDestination } from '../stock/destination-words';
import { serverRecordsOn } from '../owner-records/mode';
import { buildHarvest, harvestGate, isPlanned, type Gate } from '../spray/harvest';
import { athensToday } from '../plantings/planting';
import { reiByParcel, reiToday } from '../summary/rei';
import { reiWhen } from './ReiLines';
import { athensInstant, athensLocalNow, instantOf } from '../spray/time';
import { clockWrong } from '../sync/clock';
import { useSubmit } from './useSubmit';
import { SaveFailed } from './SaveFailed';
import { CropIcon, SheetActions } from './ds';
import { Icon } from './icons/Icon';
import type { Row } from '../db/schema';
import { nameOf } from './screens';
import { dataSettled, useRows } from './useRows';
import { useFormMode, leaveAtTop } from './useFormMode';
import { BackBar } from './BackBar';
import { CrateCounter, MAX_CRATES } from './CrateCounter';

const text = (v: unknown): string => (typeof v === 'string' ? v : '');

/**
 * The harvest counter. The planting must have NO running or unknown waiting period at the time chosen: otherwise the screen says why and saving is
 * impossible. There is no override and no «unblock» button: only a known waiting period that has run out opens the harvest.
 */
/** Language-free symbols (see WorkerApp). */
const MARK = { ok: '✓' } as const;
const MAIN = new Set(['growing', 'harvesting']);

/** `preselect` (dv-24): the planting a «Κοπή» button on Σήμερα was drawn for. It is chosen ONLY if, when the form has read its tables, that planting is free by the same rules as the chips below (not planned, no running or unknown wait, no re-entry line; an unreadable table makes `gateOf` unknown, so it needs no flag of its own); otherwise nothing is chosen. Never the worker, never the destination. */
export function HarvestForm({ onDone, farmId = activeFarm.value, actorId, big = false, preselect }: { onDone: (saved: boolean) => void; farmId?: string; actorId?: string; big?: boolean; preselect?: string }) {
  useFormMode(true);
  const { busy, failed: saveFailed, submit } = useSubmit(true);
  const labelRows = useRows('label_uses'); const plantings = useRows('plantings'); const crops = useRows('crops'); const parcels = useRows('parcels'); const links = useRows('job_plantings'); const sprays = useRows('job_spray'); const workers = useRows('workers');
  const roster = (workers.rows ?? []).filter((w) => !w.deleted_at);
  const [cutBy, setCutBy] = useState(actorId ?? '');       // a worker's own phone sends her roster entry; the owner picks
  const [planting, setPlanting] = useState('');
  const [crates, setCrates] = useState('');
  const [when, setWhen] = useState(athensLocalNow(new Date()) ?? '');
  const [note, setNote] = useState('');
  const [dest, setDest] = useState<Destination | undefined>(undefined);
  const [recvName, setRecvName] = useState(''); const [recvPhone, setRecvPhone] = useState('');
  const [failed, setFailed] = useState(0);        // how many times a save was refused: the first error is focused each time
  const [savedLine, setSavedLine] = useState('');
  const [savedN, setSavedN] = useState(0);      // counts the saves: a second identical line must scroll into view again
  useEffect(() => { if (savedN > 0) document.querySelector<HTMLElement>('[data-testid="harvest-saved-line"]')?.scrollIntoView({ block: 'start' }); }, [savedN]);   // the worker's form stays open and long: bring the line into view (hata-51)
  const at = athensInstant(when) ?? '';
  // hata-128: a table the phone could not READ is not an empty table. If the spray rows, their links to plantings, the label values or the plantings themselves failed to read, no waiting period is known: every planting is
  // «unknown» (blocked) and nothing can be saved. (`?? []` below only stands in while a read is still running: the chips are not drawn until every read has answered.)
  const unreadable = links.failed || sprays.failed || labelRows.failed || plantings.failed || crops.failed || parcels.failed;   // hata-135: a planting the phone cannot NAME (crops) or place (parcels) is not offered as free either
  const UNKNOWN: Gate = { ok: false, reason: 'unknown' };
  const gateOf = (id: string): Gate => (unreadable ? UNKNOWN : harvestGate(id, instantOf(new Date()) ?? '', links.rows ?? [], sprays.rows ?? [], plantings.rows ?? [], labelRows.rows ?? []));
  const gate = planting ? gateOf(planting) : undefined;
  const blocked = gate && !gate.ok ? gate : undefined;
  const wrongClock = clockWrong(Date.now());   // tp-18 (Bora): a doubtful phone clock = a red line and a shut gate until the clock is right
  // hata-50 (display only): the field's re-entry line, the same rows as Σήμερα. A planting the per-planting gate calls free is still never drawn as free while its field has such a line; nothing is blocked.
  const reiOf = reiByParcel(reiToday((parcels.rows ?? []).filter((x) => !x.deleted_at), instantOf(new Date()) ?? '', athensToday(new Date()) ?? '', plantings.rows ?? [], links.rows ?? [], sprays.rows ?? [], labelRows.rows ?? [], unreadable || parcels.failed));   // hata-131: the same flag as the gate above (display only: the form is already blocked then)
  // q-2f: the six tables below are read one by one; chips drawn before the last read are shown without their crop name or their lock / «until» mark (a locked chip looks free for a moment).
  // Draw none until every read has answered (a failed read counts as answered: that case is unchanged).
  const settled = [labelRows, plantings, crops, parcels, links, sprays].every((r) => r.rows !== null || r.failed);
  const live = settled ? (plantings.rows?.filter((p) => !p.deleted_at) ?? []) : [];
  const name = (p: Row) => t('spray.planting', { crop: nameOf(crops.rows?.find((c) => c.id === p.crop_id) ?? {}), parcel: text(parcels.rows?.find((x) => x.id === p.parcel_id)?.name) });
  const parcelOf = (p: Row): string => text(parcels.rows?.find((x) => x.id === p.parcel_id)?.name);
  const cratesN = parseWhole<'Crates'>(crates);
  const slugOf = (p: Row): string => text(crops.rows?.find((c) => c.id === p.crop_id)?.slug);
  const cropOf = (p: Row): string => nameOf(crops.rows?.find((c) => c.id === p.crop_id) ?? {});
  const sameIn = (p: Row, q: Row): boolean => q.parcel_id === p.parcel_id && cropOf(q) === cropOf(p);
  const dated = (p: Row): string => (p.sown_on ? formatDate(text(p.sown_on)) : '');
  /** Under a parcel heading a chip is the crop only; two plantings of one crop in one field add the sowing date, and the area when even that is equal. */
  const labelOf = (p: Row): string => {
    const twins = live.filter((q) => sameIn(p, q));
    if (twins.length < 2) return cropOf(p);
    const sameDate = twins.some((q) => q.id !== p.id && dated(q) === dated(p));
    return [cropOf(p), dated(p), sameDate && p.area_str !== undefined ? formatArea(p.area_str as string | number) : ''].filter(Boolean).join(' · ');
  };
  const markOf = (p: Row): string => {
    if (isPlanned(p)) return t('planting.status.planned');      // planned, not sown yet: nothing to cut
    const g = gateOf(String(p.id));
    if (g.ok) { const r = reiOf.get(text(p.parcel_id)); return r ? reiWhen(r, t) : ''; }
    return g.reason === 'running' && g.until ? t('harvest.chip.until', { d: formatDateTime(g.until) }) : t('harvest.chip.unknown');
  };
  /** hata-102: a chip whose text holds a date or a number («έως Πέμ 10 Δεκ, 09:00», «Ρόκα · Πέμ 26 Νοε») has an unbreakable «Πέμ 10 Δεκ,» unit wider than a half-row chip's text at 320 px, so the comma or the month broke off: tokens.css gives such a chip the whole row below 360 px (375 px keeps two to a row). */
  const classOf = (p: Row): string => (isPlanned(p) || markOf(p) !== '' ? 'pick wide' : /\p{Nd}/u.test(labelOf(p)) ? 'pick dated' : 'pick');   // rk-5: a chip with a lock line takes the whole row (the lock and its date have a line of their own)
  const mainFirst = (a: Row, b: Row): number => Number(text(b.status) === 'harvesting') - Number(text(a.status) === 'harvesting');
  const main = live.filter((p) => MAIN.has(text(p.status))).sort(mainFirst);
  const others = live.filter((p) => !MAIN.has(text(p.status)));
  const freeNow = main.filter((p) => markOf(p) === '');      // rk-5: the plantings that can be cut come first; every one with a lock line (waiting, unknown, re-entry) goes below, with the other plantings
  const lockedNow = main.filter((p) => markOf(p) !== '');
  const preselected = useRef(false);
  const pre = preselect !== undefined && settled ? live.find((x) => x.id === preselect) : undefined;
  const preOk = pre !== undefined && !isPlanned(pre) && gateOf(String(preselect)).ok && !reiOf.has(text(pre.parcel_id));   // dv-24: the decision is the chip's own (markOf is '' only for a free planting without a re-entry line)
  const cur = planting || (preOk && !preselected.current ? String(preselect) : '');   // rk-5: the first settled frame already shows the «Κοπή» planting (folded), the effect below only stores the choice: no frame with the list open
  const chosen = live.find((p) => p.id === cur);
  useEffect(() => { if (preselect !== undefined && settled && !preselected.current) { preselected.current = true; if (preOk) setPlanting(preselect); } });   // once, after every read has answered
  /** `field`: the chip names its field itself («Ρόκα · Πευκάκια») because no parcel heading stands over it (the list below the free ones). */
  const chip = (p: Row, field: boolean) => (
    <button class={classOf(p)} key={p.id} data-testid="harvest-chip" disabled={isPlanned(p)} aria-pressed={planting === p.id} onClick={() => setPlanting(String(p.id))}>
      <CropIcon slug={slugOf(p)} size="var(--icon-sm)" />
      <span><b data-name>{planting === p.id ? `${MARK.ok} ` : ''}{field ? t('spray.planting', { crop: labelOf(p), parcel: parcelOf(p) }) : labelOf(p)}</b>{markOf(p) ? <small data-mark><Icon name="lock" size="var(--icon-md)" />{markOf(p)}</small> : null}</span>
    </button>
  );
  const picker = (list: Row[]) => [...new Set(list.map((p) => text(p.parcel_id)))].map((pid) => (
    <div key={pid}>
      <h3>{text(parcels.rows?.find((x) => x.id === pid)?.name)}</h3>
      <div class="seg two">{list.filter((p) => text(p.parcel_id) === pid).map((p) => chip(p, false))}</div>
    </div>
  ));
  const lower = [...lockedNow, ...others];
  const lists = <>{picker(freeNow)}{lower.length > 0 && <><h2>{t('harvest.others')}</h2><div class="seg two lower">{lower.map((p) => chip(p, true))}</div></>}</>;
  const cratesError = failed > 0 ? (!cratesN.known ? t('harvest.error.crates') : cratesN.value < 1 ? t('harvest.error.zero') : cratesN.value > MAX_CRATES ? t('harvest.error.max', { max: MAX_CRATES }) : '') : '';
  useEffect(() => { if (failed > 0) document.querySelector<HTMLElement>('main [data-error]')?.focus(); }, [failed]);
  const save = async () => {
    const r = buildHarvest({ plantingId: planting, crates, harvestedAt: at, note, cutBy }, links.rows ?? [], sprays.rows ?? [], farmId, new Date().toISOString(), crypto.randomUUID(), plantings.rows ?? [], labelRows.rows ?? [], clockWrong(Date.now()));
    if (unreadable || !r.ok) { setFailed((n) => n + 1); return; }   // hata-128: also when a waiting-period table could not be read. tp-14: a missing destination is not a failure on any screen: blank = unknown, no default
    const where = dest !== undefined && await serverRecordsOn(db, farmId) ? { destination: serverDestination(dest) } : {};   // the server column exists (0036) once the owner confirmed it; before that the answer stays on this phone
    // hata-143b: the record and «where it went» are ONE transaction: a refusal of either writes NOTHING, so the form that stays open can never be tapped into a second (duplicate) append-only record
    try {
      await db.transaction('rw', [db.job_harvest, db.outbox, db.settings], async () => {
        await put(db, 'job_harvest', { ...r.row, ...(actorId ? { actor_id: actorId } : {}), ...where }, 'insert');
        if (dest !== undefined) await saveDestination(db, farmId, String(r.row.id), { d: dest, name: recvName, phone: recvPhone }, big);   // big = the worker's screen: no receiver details are kept (hata-68)
      });
    } catch (e) { await refreshPending(db).catch(() => undefined); throw e; }   // the aborted transaction wrote nothing; the counters computed inside it must not stay
    dataVersion.value++;
    if (!big) await dataSettled();   // hata-110: Σήμερα comes back with every table already re-read (the form's busy guard holds the button meanwhile), not drawn from the old rows and grown in stages
    if (big) { setSavedN((n) => n + 1); setSavedLine(cratesN.known ? tn('harvest.saved.line', cratesN.value, { crop: chosen ? cropOf(chosen) : '' }) : ''); setPlanting(''); setCrates(''); setNote(''); setDest(undefined); setRecvName(''); setRecvPhone(''); setWhen(athensLocalNow(new Date()) ?? ''); setFailed(0); }
    if (!big) leaveAtTop();      // Σήμερα shows «saved» at its top: open it there (hata-51)
    onDone(true);
  };
  const reason = blocked ? (blocked.reason === 'unknown' ? ts('harvest.blocked.unknown') : blocked.reason === 'running' ? ts(blocked.by === 'rei' ? 'harvest.blocked.rei' : 'harvest.blocked.running', { d: formatDateTime(blocked.until ?? '') }) : ts('harvest.blocked.time')) : '';
  const chosenRei = chosen ? reiOf.get(text(chosen.parcel_id)) : undefined;
  const reiNote = chosenRei === undefined ? '' : chosenRei.state === 'running' ? ts('worker.lock.running', { d: formatDateTime(chosenRei.until) }) : ts('worker.lock.unknown');
  const chosenLine = chosen ? <span class="chosen-text"><strong>{labelOf(chosen)}</strong>{' '}<small>{parcelOf(chosen)}</small></span> : null;   // hata-166: the crop and its field on two lines, with a space between them in the text too
  const folded = preselect !== undefined && cur === preselect;   // rk-5: the planting that «Κοπή» chose is the summary of the folded list (a tap opens it); any other choice shows the list
  const title = t(big ? 'worker.tab.harvest' : 'harvest.add');   // dt-10 (49): on the worker screen the form's title IS the label of the button that opened it
  return (
    <section>
      {!big && <BackBar onBack={() => onDone(false)} />}
      <h1 data-testid={big ? 'worker-form-title' : undefined}>{title}</h1>
      <h2>{t('harvest.planting')}</h2>
      {savedLine && <p class="msg" role="status" data-testid="harvest-saved-line">{savedLine}</p>}
      {folded
        ? <details class="fold pick-fold" data-testid="harvest-fold"><summary data-testid="harvest-chosen">{chosenLine}<span aria-hidden="true" class="chev" /></summary>{lists}</details>
        : lists}
      {failed > 0 && !planting && <p class="msg error" role="alert" tabIndex={-1} data-error data-testid="harvest-planting-error">{t('harvest.error.planting')}</p>}
      {!blocked && chosen && reiOf.has(text(chosen.parcel_id)) && <p class="badge blocked bi" role="status" data-testid="harvest-rei"><Icon name="lock" size="var(--icon-sm)" /> {reiNote}</p>}
      {wrongClock && <p class="badge blocked bi" role="alert" data-testid="harvest-clock-wrong"><Icon name="lock" size="var(--icon-sm)" /> {t('harvest.clock.wrong')}</p>}
      {blocked && <p class="badge blocked bi" role="alert" data-testid="harvest-blocked"><Icon name="lock" size="var(--icon-sm)" /> {reason}</p>}
      {chosen && !folded && <p class="caption chosen-line" data-testid="harvest-chosen">{chosenLine}</p>}
      <CrateCounter value={crates} onChange={setCrates} typed={!big} />
      {actorId === undefined && (
        <>
          <h2>{t('harvest.cutby')}</h2>
          {roster.length === 0 && <p class="msg error" role="alert" data-testid="harvest-noroster">{t('harvest.cutby.none')}</p>}
          <div class="seg two" data-testid="harvest-cutby">{roster.map((w) => <button key={w.id} aria-pressed={cutBy === w.id} data-testid="harvest-cutby-option" onClick={() => setCutBy(w.id)}>{text(w.name)}</button>)}</div>
          {failed > 0 && cutBy === '' && <p class="msg error" role="alert" tabIndex={-1} data-error data-testid="harvest-cutby-error">{t('harvest.cutby.error')}</p>}
        </>
      )}
      <h2>{t('ui.dest.title')}</h2>
      <div class={big ? 'seg two big' : 'seg two'} role="group" aria-label={t('ui.dest.title')} data-testid="harvest-dest">
        <button aria-pressed={dest === 'store'} data-testid="harvest-dest-store" onClick={() => setDest('store')}>{t('ui.dest.store')}</button>
        <button aria-pressed={dest === 'dispatch'} data-testid="harvest-dest-dispatch" onClick={() => setDest('dispatch')}>{t('ui.dest.dispatch')}</button>
      </div>
      {dest === 'dispatch' && !big && (   // the receiver is the owner's: never asked, never kept on a worker screen (hata-68)
        <>
          <label class="field">{t('ui.dest.recv.name')}<input class="input" value={recvName} autoComplete="off" data-testid="harvest-recv-name" onInput={(e) => setRecvName((e.target as HTMLInputElement).value)} /></label>
          <label class="field">{t('ui.dest.recv.phone')}<input class="input" type="tel" value={recvPhone} autoComplete="off" data-testid="harvest-recv-phone" onInput={(e) => setRecvPhone((e.target as HTMLInputElement).value)} /></label>
          <p class="muted">{t('ui.dest.recv.note')}</p>
        </>
      )}
      {cratesError && <p class="msg error" role="alert" tabIndex={-1} data-error data-testid="harvest-crates-error">{cratesError}</p>}
      <label class="field">{t('harvest.time')}
        <input class="input" type="datetime-local" value={when} onInput={(e) => setWhen((e.target as HTMLInputElement).value)} />
      </label>
      <label class="field">{t('harvest.note')}
        <input class="input" value={note} autoComplete="off" onInput={(e) => setNote((e.target as HTMLInputElement).value)} />
      </label>
      <SaveFailed failed={saveFailed} />
      <SheetActions><button class={big ? 'btn big' : 'btn'} data-testid="harvest-save" data-picked={planting ? '' : undefined} disabled={busy || blocked !== undefined || wrongClock} onClick={() => void submit(save)}>{t('harvest.save')}</button></SheetActions>
      <button class={big ? 'btn secondary big' : 'btn secondary'} data-testid="harvest-cancel" onClick={() => onDone(false)}>{t('product.cancel')}</button>
    </section>
  );
}

/** The harvests recorded so far, newest first. */
export function Harvests() {
  const rows = useRows('job_harvest'); const plantings = useRows('plantings'); const crops = useRows('crops'); const parcels = useRows('parcels');
  const list = [...(rows.rows ?? [])].sort((a, b) => text(b.harvested_at).localeCompare(text(a.harvested_at)));
  const people = useRows('workers');
  const cards = list.map((h) => {
    const p = plantings.rows?.find((x) => x.id === h.planting_id);
    const n = parseWhole<'Crates'>(text(h.crates_str));
    return { h, title: t('spray.planting', { crop: nameOf(crops.rows?.find((c) => c.id === p?.crop_id) ?? {}), parcel: text(parcels.rows?.find((x) => x.id === p?.parcel_id)?.name) }), count: n.known ? tn('harvest.count', n.value) : t('value.unknown'), when: formatDateTime(text(h.harvested_at)), who: t('harvest.cutby.line', { name: text(people.rows?.find((w) => w.id === h.cut_by)?.name) || t('value.unknown') }) };
  });
  return (
    <>
      <h2>{t('harvest.title')}</h2>
      {rows.rows && cards.length === 0 && <p class="muted">{t('harvest.empty')}</p>}
      {cards.map((c) => <div class="card" key={c.h.id} data-testid="harvest">{c.title}<small>{c.count}</small><small>{c.when}</small><small data-testid="harvest-who">{c.who}</small></div>)}
    </>
  );
}
