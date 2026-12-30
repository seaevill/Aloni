import { useEffect, useRef, useState } from 'preact/hooks';
import { signal } from '@preact/signals';
import { SheetActions } from './ds';
import { activeFarm, dataVersion, db } from '../db';
import { formatDate, t } from '../i18n';
import { formatQty } from '../i18n/format';
import { athensToday } from '../plantings/planting';
import { SaveFailed } from './SaveFailed';
import { InvalidInput } from '../records/invalid';
import { useSubmit } from './useSubmit';
import { showUndo } from './Toast';
import { addWork, loadWork, removeWork, restoreWork, snapshotOf, type Snapshot, type Work } from '../fieldwork/fieldwork';
import type { Day } from '../weather/strip';
import { weatherLine } from '../weather/line';
import './fieldwork.css';
import { Icon } from './icons/Icon';

// Χωράφι › «Λίπανση / Άρδευση»: RECORDS of what was done, typed by the owner (the app suggests nothing). The weather of that day is copied from the stored weather when it is known.
// Kept on this phone per farm (the server tables exist but do not sync yet); the screen says so.
const MAX_SHOWN = 5;
const restored = signal<readonly string[]>([]);   // hata-187d: the ids of the last «Αναίρεση»; its tap may come when the card that offered it is gone
const lineOf = (w: Work): string => {
  if (w.kind === 'fertilise') return [t('ui.work.fertilise'), t('ui.work.nform', { v: w.n_form ?? '' }), w.n_kg_per_str ? t('ui.work.nkg', { v: w.n_kg_per_str }) : ''].filter((x) => x !== '').join(' · ');
  return [t('ui.work.irrigate'), w.minutes ? t('ui.work.minutes', { v: w.minutes }) : '', w.m3 ? t('ui.work.m3', { v: w.m3 }) : ''].filter((x) => x !== '').join(' · ');
};

export function FieldWorkCard({ parcelId, days, onChange }: { parcelId: string; days: readonly Day[]; onChange?: (all: Work[]) => void }) {
  const { busy, failed, submit } = useSubmit(true);     // hata-143k: a refused save / remove is said in the card (and is NOT the field hint)
  const farm = activeFarm.value; const today = athensToday(new Date()) ?? '1970-01-01';
  const [all, setAll] = useState<Work[]>([]); const [kind, setKind] = useState<'fertilise' | 'irrigate'>(); const [bad, setBad] = useState(false);
  const [day, setDay] = useState(today); const [nForm, setNForm] = useState(''); const [nKg, setNKg] = useState(''); const [minutes, setMinutes] = useState(''); const [m3, setM3] = useState('');
  const [kept, setKept] = useState<readonly string[]>([]);   // hata-187d: ids saved or brought back while this card is open, oldest action first
  const keep = (...ids: string[]) => setKept((cur) => [...cur.filter((id) => !ids.includes(id)), ...ids]);
  const restoredBefore = useRef(restored.value);   // an undo from before this card was opened is not this card's
  useEffect(() => { if (restored.value !== restoredBefore.current) keep(...restored.value); }, [restored.value]);
  const load = async () => { const stored = await loadWork(db, farm); setAll(stored); onChange?.(stored); };
  useEffect(() => { void load(); }, [farm, dataVersion.value]);
  // hata-143l: once the write has landed a refused RE-READ is not «failed» (a retry would add a second record with a new id): show what was stored, the records we had plus / minus this one
  const reloadAfter = async (shown: (cur: Work[]) => Work[]) => { try { await load(); } catch { const next = shown(all); setAll(next); onChange?.(next); } };
  // hata-187b: `all` is in entry order; newest day first, and within one day the last entry first
  const sorted = all.filter((w) => w.parcel_id === parcelId).reverse().sort((a, b) => b.day.localeCompare(a.day));
  // hata-187d: what was saved or brought back while the card is open gets a place first, whatever its day (an older one looked lost); if more than 5, the latest 5. The other places: newest day first.
  const pinned = kept.flatMap((id) => sorted.filter((w) => w.id === id)).slice(-MAX_SHOWN);
  const shown = new Set([...pinned, ...sorted.filter((w) => !pinned.includes(w))].slice(0, MAX_SHOWN));
  const mine = sorted.filter((w) => shown.has(w));
  const open = (k: 'fertilise' | 'irrigate') => { setKind(k); setBad(false); setDay(today); setNForm(''); setNKg(''); setMinutes(''); setM3(''); };
  const save = async () => {
    if (kind === undefined) return;
    let rec: Work;
    try { rec = await addWork(db, farm, { parcel_id: parcelId, kind, day, n_form: nForm, n_kg_per_str: nKg, minutes, m3 }, crypto.randomUUID(), today, snapshotOf(days, day)); } catch (e) { if (e instanceof InvalidInput) { setBad(true); return; } throw e; }   // only a typed value that is not acceptable is the field hint
    setBad(false); setKind(undefined); keep(rec.id);
    await reloadAfter((cur) => [...cur, rec]);
  };
  // hata-186: undo instead of a confirm dialog; dataVersion also reaches a card opened again within the 5 s
  const remove = async (w: Work) => {
    await removeWork(db, farm, w.id);
    const restoreId = crypto.randomUUID();
    showUndo(t('ui.removed'), async () => { await restoreWork(db, farm, w, restoreId); restored.value = [w.id, restoreId]; dataVersion.value++; });   // phone record: same id; server: the new row
    await reloadAfter((cur) => cur.filter((x) => x.id !== w.id));
  };
  const errorText = t(kind === 'fertilise' ? 'ui.work.err.fertilise' : 'ui.work.err.irrigate');
  return (
    <section class="card fieldwork" data-testid="fieldwork">
      <h3>{t('ui.work.title')}</h3>
      {mine.length === 0 && <p class="muted" data-testid="work-none">{t('ui.work.none')}</p>}
      {mine.map((w) => (
        <div key={w.id} class="work-item" data-testid="work-item" data-kind={w.kind}>
          <strong>{formatDate(w.day)}</strong>
          <span>{lineOf(w)}</span>
          <small data-testid="work-wx">{weatherLine(w.weather).split(/(\d+–\d+)/).map((part, i) => (i % 2 ? <span class="work-range">{part}</span> : part))}</small>
          <button type="button" class="btn quiet" data-testid="work-remove" disabled={busy} onClick={() => void submit(() => remove(w))}>{t('ui.work.remove')}</button>
        </div>
      ))}
      <SaveFailed failed={failed} />
      {kind === undefined && <div class="fieldwork-buttons-box"><div class="fieldwork-buttons">
        <button type="button" class="btn secondary" data-testid="work-add-fertilise" onClick={() => open('fertilise')}><span class="btn-ico" aria-hidden="true"><Icon name="plus" size="var(--icon-md)" /></span>{t('ui.work.add.fertilise')}</button>
        <button type="button" class="btn secondary" data-testid="work-add-irrigate" onClick={() => open('irrigate')}><span class="btn-ico" aria-hidden="true"><Icon name="plus" size="var(--icon-md)" /></span>{t('ui.work.add.irrigate')}</button>
      </div></div>}
      {kind !== undefined && <div class="fieldwork-form" data-testid="work-form">
        <label class="field"><span class="ds-muted">{t('ui.work.day')}</span><input class="input" type="date" max={today} value={day} data-testid="work-day" onInput={(e) => setDay((e.target as HTMLInputElement).value)} /></label>
        {kind === 'fertilise' && <>
          <label class="field"><span class="ds-muted">{t('ui.work.nform.label')}</span><input class="input" value={nForm} autoComplete="off" data-testid="work-nform" onInput={(e) => setNForm((e.target as HTMLInputElement).value)} /></label>
          <label class="field"><span class="ds-muted">{t('ui.work.nkg.label')}</span><input class="input" inputMode="decimal" value={nKg} autoComplete="off" data-testid="work-nkg" onInput={(e) => setNKg((e.target as HTMLInputElement).value)} /></label>
        </>}
        {kind === 'irrigate' && <>
          <label class="field"><span class="ds-muted">{t('ui.work.minutes.label')}</span><input class="input" inputMode="numeric" value={minutes} autoComplete="off" data-testid="work-minutes" onInput={(e) => setMinutes((e.target as HTMLInputElement).value)} /></label>
          <label class="field"><span class="ds-muted">{t('ui.work.m3.label')}</span><input class="input" inputMode="decimal" value={m3} autoComplete="off" data-testid="work-m3" onInput={(e) => setM3((e.target as HTMLInputElement).value)} /></label>
        </>}
        {bad && <p class="msg error" role="alert" data-testid="work-error">{errorText}</p>}
        <SheetActions><button type="button" class="btn" data-testid="work-save" disabled={busy} onClick={() => void submit(save)}>{t('ui.work.save')}</button></SheetActions>
        <button type="button" class="btn quiet" data-testid="work-cancel" onClick={() => setKind(undefined)}>{t('ui.work.cancel')}</button>
      </div>}
      <small data-testid="work-local">{t('ui.work.local')}</small>
      <small data-testid="work-note">{t('ui.work.note')}</small>
    </section>
  );
}
