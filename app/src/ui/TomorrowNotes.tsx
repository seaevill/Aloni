import { useEffect, useState } from 'preact/hooks';
import { activeFarm, dataVersion, db } from '../db';
import { formatDate, t } from '../i18n';
import { nextDay } from '../orders/tomorrow';
import { athensToday } from '../plantings/planting';
import { put, putLocal } from '../repo';
import { moveLocalNotes } from '../owner-records/move-notes';
import { buildDayNote } from '../owner-records/records';
import { serverNotesOn } from '../owner-records/mode';
import { useRows } from './useRows';
import { logRefused, useSubmit } from './useSubmit';
import { SaveFailed } from './SaveFailed';
import { Icon } from './icons/Icon';
import { ErrorState } from './states';

// Εργασίες → notes for the next days («＋ Σημείωση για αύριο»). The owner and the worker write and read them; a note a worker wrote is tagged «από εργάτη».
// On the SERVER (SQL 0039; the owner's confirmation, or a signed-in worker's phone) the notes are shared between phones and «from a worker» is set by the SERVER from the writer's role; before that they stay on this phone per farm, exactly as before.
interface Note { id: string; day: string; text: string; byWorker: boolean }
const key = (farm: string): string => `tomorrow_notes:${farm}`;

export function TomorrowNotes({ byWorker = false, workerOnRealFarm = false }: { byWorker?: boolean; workerOnRealFarm?: boolean }) {
  const farm = activeFarm.value;
  const rows = useRows('day_notes');
  const [server, setServer] = useState<boolean | null>(null);
  const [local, setLocal] = useState<Note[]>([]); const [text, setText] = useState(''); const [bad, setBad] = useState(false);
  const [failed, setFailed] = useState(false); const [moveFailed, setMoveFailed] = useState(false); const [attempt, setAttempt] = useState(0);
  const load = async () => setLocal(((await db.settings.get(key(farm)))?.value as Note[] | undefined) ?? []);
  // hata-138: where the notes live (the phone's settings) and the phone's own notes are ONE read: if the phone could not read it the box says so (the existing error band) and offers no field and no button,
  // because a phone copy that did not read looks empty and a note typed then would have replaced the notes that are on the phone. Nothing is guessed; «Δοκιμή ξανά» reads again.
  useEffect(() => {
    let live = true;
    setFailed(false);
    void (async () => {
      try { const on = await serverNotesOn(db, workerOnRealFarm); await load(); if (live) setServer(on); }
      catch { if (live) setFailed(true); }
    })();
    return () => { live = false; };
  }, [farm, workerOnRealFarm, attempt]);
  const today = athensToday(new Date()) ?? '';
  useEffect(() => {          // the first time on the server (owner): the notes typed on this phone move up once, then the phone copy is removed
    if (!server || workerOnRealFarm || local.length === 0) return;
    void (async () => {
      try { await moveLocalNotes(db, farm, key(farm), local, new Date().toISOString()); setLocal([]); dataVersion.value++; setMoveFailed(false); }   // hata-143j: all or nothing; a refusal keeps the phone copy and says so, the next load tries again
      catch (e) { setMoveFailed(true); logRefused(e); }
    })();
  }, [server, local.length, farm]);
  const { busy, failed: refused, submit } = useSubmit(true);   // hata-143i: a refused write keeps the typed note and says so
  const add = () => submit(async () => {
    if (text.trim() === '') { setBad(true); return; }
    setBad(false);
    if (server) {
      const r = buildDayNote({ day: nextDay(today), text }, farm, new Date().toISOString(), crypto.randomUUID());
      if (!r.ok) { setBad(true); return; }
      await put(db, 'day_notes', r.row, 'insert'); dataVersion.value++;
    } else { const next = [...local, { id: crypto.randomUUID(), day: nextDay(today), text: text.trim(), byWorker }]; await putLocal(db, key(farm), next); setLocal(next); }   // no second read: a read that failed after the write must not read as «not saved» (a second tap would add the note twice)
    setText('');
  });
  const notes: Note[] = server
    ? (rows.rows ?? []).filter((r) => !r.deleted_at && r.status !== 'deleted' && typeof r.for_day === 'string' && typeof r.text === 'string').map((r) => ({ id: String(r.id), day: String(r.for_day), text: String(r.text), byWorker: typeof r.from_worker === 'boolean' ? r.from_worker : byWorker }))
    : local;
  const shown = notes.filter((n) => n.day >= today).sort((a, b) => a.day.localeCompare(b.day));
  // hata-140: on the server the list is the day_notes table of this phone; a table that did not read is not «no notes» (the same band, no field, no button; «Δοκιμή ξανά» reads both again)
  if (failed || (server && rows.failed)) return <section data-testid="notes"><h3>{t('ui.notes.title')}</h3><ErrorState onRetry={() => { setAttempt((a) => a + 1); dataVersion.value++; }} /></section>;
  if (server === null) return null;
  const showVisible = server && !byWorker;   // hata-69: the owner is told who reads his note. Only on the server: before that the notes stay on this phone and «all workers see this» would be untrue
  return (
    <section data-testid="notes">
      <h3>{t('ui.notes.title')}</h3>
      {shown.map((n) => <div class="card" key={n.id} data-testid="note"><span>{n.text}</span><small>{formatDate(n.day)}</small>{n.byWorker && <small><b data-testid="note-by-worker">{t('ui.notes.fromworker')}</b></small>}</div>)}
      <label class="field"><span class="ds-muted">{t('ui.notes.placeholder')}</span><input class="input" value={text} maxLength={280} autoComplete="off" data-testid="note-text" onInput={(e) => setText((e.target as HTMLInputElement).value)} /></label>
      {showVisible && <small class="muted" data-testid="note-visibility">{t('ui.notes.visible')}</small>}
      {bad && <p class="msg error" role="alert" data-testid="note-error">{t('ui.notes.err')}</p>}
      <SaveFailed failed={refused || moveFailed} />
      <button class="btn secondary" data-testid="note-add" disabled={busy} onClick={() => void add()}><span class="btn-ico" aria-hidden="true"><Icon name="plus" size="var(--icon-sm)" /></span>{t('ui.notes.add')}</button>
    </section>
  );
}
