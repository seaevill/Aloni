import { Bell } from './Bell';
import { useTrayHeights } from './useTrayHeights';
import { SaveFailed } from './SaveFailed';
import { useEffect, useRef, useState } from 'preact/hooks';
import { activeFarm, dataVersion, db } from '../db';
import { AUTH_ENABLED, DEMO_FARM_ID, SYNC_CONNECTED } from '../config';
import { session } from '../auth/gotrue';
import { pendingOps, putRpc, rejectedOps, unsyncedIds } from '../repo';
import { groupJobs } from '../summary/jobs';
import { athensToday } from '../plantings/planting';
import { COMPLETE } from '../worker/remote';
import { cancelHeld, commitHeld, holdAction, type Held } from '../worker/held';
import { RPC_PREFIX } from '../repo';
import { formatDate, formatDateTime, lang, t, tn, ts, type I18nKey, LANGS, LANG_META, ensureLang, restoreOwnerLang, setWorkerLang, workerLang } from '../i18n';
import { UNIT_KEYS } from './LabelUseForm';
import { formatDose } from '../i18n/format';
import { known, type Decimal } from '@aloni/rules-core';
import { put, putLocal, putMany } from '../repo';
import { isLate } from '../spray/spray';
import { storePhoto } from '../media/photo';
import { MediaThumb } from './Photos';
import { Chip } from './ds/Chip';
import { StartChips } from './StartChips';
import { CheckDraw } from './ds/CheckDraw';
import { Icon, type IconName } from './icons/Icon';
import { CropIcon } from './illustrations/crops/CropIcon';
import { TomorrowNotes } from './TomorrowNotes';
import { RecurringToday } from './RecurringJobs';
import { buildObservation, completeSprayJob, OBSERVATION_KINDS, SKIP_REASONS, skipSprayJob, type ObservationKind, type SkipReason } from '../worker/jobs';
import { athensInstant, athensLocalNow, instantOf } from '../spray/time';
import { doneBlocked, reiLockJob, type Lock } from '../spray/harvest';
import { useSubmit } from './useSubmit';
import type { Row } from '../db/schema';
import { DemoRibbon } from './DemoRibbon';
import { newestFirst } from '../worker/newest-first';
import { HarvestForm } from './HarvestForm';
import { nameOf } from './screens';
import { workerSentLine } from '../sync/saved-where';
import { online } from './sync';
import { showHeldUndo } from './Toast';
import { anyFailed, useRows } from './useRows';
import { priorApps } from '../spray/apps';
import { workerSelf, workerView } from './nav';
import { ReiLines } from './ReiLines';
import { reiToday } from '../summary/rei';
import { explainRejection } from '../sync/rejection';

const LANG_NAME = { el: 'lang.name.el', tr: 'lang.name.tr', en: 'lang.name.en', hi: 'lang.name.hi' } as const;
const DATA_LINES = ['worker.data.who', 'worker.data.what', 'worker.data.why', 'worker.data.noloc', 'worker.data.rights', 'worker.data.full'] as const;
/** Language-free symbols: they show in every language, whatever the translation says (a worker who cannot read the words still sees ✓ ✗ 🔒). */
const MARK = { ok: '✓', no: '✗' } as const;
const HOLD_MS = 10000; // 10 seconds to take it back
const JOB_GROUPS = [['overdue', 'jobs.group.overdue'], ['today', 'jobs.group.today'], ['tomorrow', 'jobs.group.tomorrow'], ['later', 'jobs.group.later']] as const;
/** dv-22: the two bottom buttons: the form each opens, its label key (the old tab labels) and its icon. */
const ACTIONS = [['harvest', 'worker.tab.harvest', 'crate'], ['observe', 'worker.tab.observe', 'camera']] as const;
const text = (v: unknown): string => (typeof v === 'string' ? v : '');
const SKIP_KEYS: Record<SkipReason, I18nKey> = { rain: 'worker.skip.rain', wind: 'worker.skip.wind', no_product: 'worker.skip.no_product', other: 'worker.skip.other' };
/** dv-32: the icon of each observation kind (the label stays as it was; the icon is only a help for a worker who reads slowly). */
const KIND_ICONS: Record<ObservationKind, IconName> = { dew: 'drop', frost_damage: 'snowflake', pest: 'bug', disease: 'blight', other: 'more' };
const KIND_KEYS: Record<ObservationKind, I18nKey> = { dew: 'worker.kind.dew', frost_damage: 'worker.kind.frost_damage', disease: 'worker.kind.disease', pest: 'worker.kind.pest', other: 'worker.kind.other' };

/**
 * The worker's screens, on the SAME phone, for the Demo farm only: the jobs the manager assigned (done / not done, 72 px buttons, 10 s undo),
 * the harvest counter and an observation. The worker cannot change the product or the dose: there is no input for them.
 */
export function WorkerApp() {
  useTrayHeights();
  const obs = useSubmit(true);      // hata-143c: a refused hold of the observation is said out loud and the form keeps what was entered
  const { busy, failed: saveFailed, submit } = useSubmit(true);   // hata-143b: a refused hold of «Έγινε» is said out loud (the typed note stays)
  const skip = useSubmit(true);     // hata-143e: the same for «not done» (a refused hold is said out loud, the reason form stays open)
  const claim = useSubmit(true);    // hata-143e: and for «Το αναλαμβάνω» on the board (a refused write is said under that job, the job stays on the board)
  const [claimFor, setClaimFor] = useState('');   // the board job whose take was refused: the message belongs under it only
  const workers = useRows('workers'); const jobs = useRows('jobs'); const links = useRows('job_plantings'); const plantings = useRows('plantings');
  const sprays = useRows('job_spray'); const crops = useRows('crops'); const products = useRows('products'); const labels = useRows('label_uses'); const parcels = useRows('parcels');
  const real = activeFarm.value !== DEMO_FARM_ID; // a signed-in WORKER on the real farm (Έγινε = a call to the server); otherwise the Demo farm's practice view
  const farm = activeFarm.value;
  const people = workers.rows?.filter((w) => !w.deleted_at && (real ? w.user_id === session.value?.user_id : w.name !== 'Bora')) ?? [];
  const me = people.find((w) => w.id === workerView.value) ?? people[0];
  const [noticeSeen, setNoticeSeen] = useState<boolean | null>(null); const [ackFailed, setAckFailed] = useState(false);
  useEffect(() => { const w = workerLang(); if (w) void ensureLang(w).then(() => { lang.value = w; }).catch(() => undefined); return restoreOwnerLang; }, []);      // the worker's language lives only while this view is open
  useEffect(() => { workerSelf.value = me ? text(me.id) : undefined; }, [text(me?.id)]);
  useEffect(() => { void db.settings.get(`notice_seen_at:${text(me?.id)}`).then((r) => setNoticeSeen(r !== undefined)).catch(() => setNoticeSeen(false)); }, [text(me?.id)]);   // hata-142: a read that is refused = unknown = NOT seen: the card stays open (a worker who did confirm may see it again; accepted)
  const ackNotice = async () => { try { await putLocal(db, `notice_seen_at:${text(me?.id)}`, new Date().toISOString()); setAckFailed(false); setNoticeSeen(true); } catch { setAckFailed(true); } };   // hata-143: a refused write is said, the card stays open (it was never confirmed)
  const [langOpen, setLangOpen] = useState(false);   // the four languages hide behind ONE button
  const [tabId, setTabId] = useState<'jobs' | 'harvest' | 'observe'>('jobs');   // dv-22: not tabs any more: «jobs» is the one screen, the other two are the forms opened by the two bottom buttons
  const [lateReason, setLateReason] = useState(''); // «λόγος καθυστέρησης» for a time more than 7 days back
  const [harvestSaved, setHarvestSaved] = useState(false); // the «saved on the phone» line after a harvest record
  const [open, setOpen] = useState<{ job: string; mode: 'done' | 'skip' } | undefined>(undefined);
  const [held, setHeld] = useState<string[]>([]);
  const [photoId, setPhotoId] = useState<string | undefined>(undefined); const [photoAt, setPhotoAt] = useState(''); const [photoFailed, setPhotoFailed] = useState(false); const photoFile = useRef<HTMLInputElement>(null);
  const [lockMsg, setLockMsg] = useState<{ job: string; text: string } | undefined>(undefined); // what a press on a CLOSED «Έγινε» answers
  const [harvestWaiting, setHarvestWaiting] = useState(false); // a harvest record of this phone still waits in the outbox
  const [queued, setQueued] = useState<string[]>([]); // jobs whose «Έγινε» waits in the outbox for the signal
  const [claiming, setClaiming] = useState<string[]>([]); // open jobs whose «Το αναλαμβάνω» waits in the outbox for the signal (the SERVER decides who is first)
  useEffect(() => { void db.outbox.where('status').equals('pending').toArray().then((r) => setClaiming(r.filter((o) => o.table === `${RPC_PREFIX}claim_job`).map((o) => o.row_id))); }, [pendingOps.value, dataVersion.value]);
  const lostClaims = new Set(rejectedOps.value.filter((o) => o.table === `${RPC_PREFIX}claim_job` && o.reason === 'taken').map((o) => o.row_id));   // the server said «taken»: someone else was first
  // hata-125: every OTHER refusal (a refused observation, harvest, …) is said on the worker's phone too; «taken» keeps its own line under the job. Nothing is deleted or re-sent.
  const refused = SYNC_CONNECTED ? rejectedOps.value.filter((o) => !(o.table === `${RPC_PREFIX}claim_job` && o.reason === 'taken')) : [];
  const refusedWhat = [...new Set(refused.map((o) => explainRejection(o.table, o.reason, o.code).what).filter((w): w is string => w !== undefined))].map((k) => t(k as I18nKey)).join(', ');
  const refusedLine = [tn('sync.refused', refused.length), refusedWhat].filter(Boolean).join(' · ');
  useEffect(() => { void db.outbox.where('status').equals('pending').toArray().then((r) => setQueued(r.filter((o) => o.table === `${RPC_PREFIX}${COMPLETE}`).map((o) => o.row_id))); }, [pendingOps.value, dataVersion.value]);
  useEffect(() => { void db.outbox.where('status').equals('pending').toArray().then((r) => setHarvestWaiting(r.some((o) => o.table === 'job_harvest'))); }, [pendingOps.value, dataVersion.value]);
  const [when, setWhen] = useState(athensLocalNow(new Date()) ?? ''); const [startWhen, setStartWhen] = useState(''); const [startError, setStartError] = useState(false);   // the start is REQUIRED (the server asks for it) and never pre-filled
  const [note, setNote] = useState('');
  const [takenMsg, setTakenMsg] = useState('');
  const [obsFailed, setObsFailed] = useState(0);   // how many saves were refused for a missing field or kind: the message is focused each time
  const [parcel, setParcel] = useState(''); const [kind, setKind] = useState<ObservationKind | undefined>(undefined);
  useEffect(() => { if (obsFailed > 0) document.querySelector<HTMLElement>('[data-testid="observe-error"]')?.focus(); }, [obsFailed]);
  if (!me || (real && !(AUTH_ENABLED && session.value))) return null;

  // q-2g: the nine tables above are read one by one; a job card drawn before the last read has no product, no field and no lock, and the page grows as each read answers (and «no jobs» shows first).
  // Draw no job until every read has answered (a failed read counts as answered: that case is unchanged).
  const settled = [workers, jobs, links, plantings, sprays, crops, products, labels, parcels].every((r) => r.rows !== null || r.failed);
  const jobRows = settled ? (jobs.rows ?? []) : [];
  const mine = jobRows.filter((j) => j.kind === 'spray' && j.worker_id === me.id && !held.includes(j.id));
  const open_ = mine.filter((j) => j.status === 'planned' && !queued.includes(j.id));
  // the shared board (Demo practice view): an open job nobody has yet. Taking it sets the worker on the job; the first to take it wins (the job is read again right before the write).
  const free = jobRows.filter((j) => j.kind === 'spray' && j.status === 'planned' && !j.deleted_at && !j.worker_id);
  const take = async (job: Row) => {
    setClaimFor('');
    try { await takeJob(job); } catch (e) { setClaimFor(String(job.id)); throw e; }   // hata-143e: a refused write is said under this job (SaveFailed); the job stays on the board
  };
  const takeJob = async (job: Row) => {
    if (real) { if (!claiming.includes(String(job.id))) { await putRpc(db, farm, 'claim_job', String(job.id), { p_job: job.id }); dataVersion.value++; } return; }   // real farm: the server alone decides who was first; the job moves to «mine» when the answer comes back
    const now = (await db.jobs.get(job.id));
    if (!now || now.worker_id) { setTakenMsg(job.id); return; }
    await put(db, 'jobs', { ...now, worker_id: me.id });
    dataVersion.value++;
  };
  const groups = groupJobs(open_, athensToday(new Date()) ?? '');
  const waiting = mine.filter((j) => j.status === 'planned' && queued.includes(j.id));
  const finished = newestFirst(mine.filter((j) => j.status !== 'planned'));
  const harvestLine = workerSentLine({ connected: SYNC_CONNECTED, waiting: harvestWaiting });   // hata-14: «will be sent» only while the outbox still holds it
  const waitingKey: I18nKey = workerSentLine({ connected: SYNC_CONNECTED, waiting: true }) ?? 'worker.queued';
  const harvestText = [t('harvest.saved'), harvestLine ? t(harvestLine) : ''].filter(Boolean).join(' ');
  const doneLine = finished.some((j) => j.status === 'done') ? workerSentLine({ connected: SYNC_CONNECTED, waiting: finished.some((j) => j.status === 'done' && unsyncedIds.value.has(j.id)) }) : undefined;
  const plantingsOf = (job: Row) => (links.rows ?? []).filter((l) => l.job_id === job.id).map((l) => plantings.rows?.find((p) => p.id === l.planting_id)).filter((p): p is Row => !!p);
  const plantingName = (p: Row) => t('spray.planting', { crop: nameOf(crops.rows?.find((c) => c.id === p.crop_id) ?? {}), parcel: text(parcels.rows?.find((x) => x.id === p.parcel_id)?.name) });
  const unreadable = links.failed || sprays.failed || labels.failed || plantings.failed;   // hata-128: a re-entry table the phone could not read is not an empty one: the lock is «unknown», never «none»
  const lockOf = (job: Row): Lock => unreadable ? { state: 'unknown' } : reiLockJob([...new Set(plantingsOf(job).map((p) => text(p.parcel_id)))], instantOf(new Date()) ?? '', plantings.rows ?? [], links.rows ?? [], sprays.rows ?? [], labels.rows ?? []); // ANY field of the job locks it
  /** «Ψεκασμός · Μαϊντανός · Λάκκα · Πέμ 26 Νοε»: what, where and when come BEFORE the product; a part that is not known is left out, never invented. */
  const whatLine = (j: Row): string => [t('worker.kind.spray'), ...plantingsOf(j).map(plantingName)].join(' · ');   // dv-32: the same line without the day: the own job card shows the day on its own line
  const lateDay = (j: Row): string => (typeof j.planned_for === 'string' && j.planned_for !== athensToday(new Date()) ? ` · ${formatDate(j.planned_for)}` : '');   // the day, only when it is not today (it keeps its own colour on the card)
  const freeLine = (j: Row): string => [whatLine(j), typeof j.planned_for === 'string' ? formatDate(j.planned_for) : ''].filter(Boolean).join(' · ');
  const slugOf = (j: Row): string => text(crops.rows?.find((c) => c.id === plantingsOf(j)[0]?.crop_id)?.slug);
  const finishedLine = (j: Row): string => [j.status === 'done' ? t('worker.status.done') : t('worker.status.skipped'), j.done_at ? formatDateTime(text(j.done_at)) : ''].filter(Boolean).join(' · ');
  const lockText = (l: Lock): string => (l.state === 'running' ? ts('worker.lock.running', { d: formatDateTime(l.until) }) : ts('worker.lock.unknown'));
  const doseText = (j: Row) => t('labeluse.dosevalue', { v: formatDose(known(text(j.dose_str) as Decimal)), unit: t(UNIT_KEYS[j.dose_unit as keyof typeof UNIT_KEYS]) });

  /** The job disappears at once and the action is KEPT on the phone at once (settings «held_actions»); it is written as a record after 10 s, or at the next start; «Αναίρεση» removes the entry. */
  const holding = useRef(new Set<string>());      // a synchronous guard per job: a second tap while the first is being kept does nothing
  const hold = async (job: Row, h: Omit<Held, 'id' | 'at'>) => {
    if (holding.current.has(job.id)) return;
    holding.current.add(job.id);
    const entry: Held = { id: crypto.randomUUID(), at: new Date().toISOString(), ...h };
    try { await holdAction(db, entry); } catch (e) { holding.current.delete(job.id); throw e; }   // the job card, the open form and the note are still there: the form says «not saved» (hata-143b, hata-143e)
    setHeld((x) => (x.includes(job.id) ? x : [...x, job.id]));      // hata-143e: the job leaves the list only once the action is kept (it used to leave first and come back on a refusal)
    setOpen(undefined); setNote('');      // cleared only once the action is kept
    showHeldUndo(t('worker.committed'), async () => { await cancelHeld(db, entry.id); holding.current.delete(job.id); setHeld((x) => x.filter((id) => id !== job.id)); },
      async () => { try { await commitHeld(db, entry.id); dataVersion.value++; } catch { /* the entry stays and is written at the next start */ } holding.current.delete(job.id); setHeld((x) => x.filter((id) => id !== job.id)); }, HOLD_MS);
  };
  // the shutter: the photo is shrunk and re-encoded here, which drops every EXIF tag (including GPS) before anything is stored or sent
  const pickPhoto = async (e: Event) => {
    const el = e.target as HTMLInputElement; const f = el.files?.[0]; el.value = '';
    if (!f) return;
    const r = await storePhoto(db, farm, f, new Date().toISOString());
    setPhotoFailed(r.result === 'error');
    if (r.id) { setPhotoId(r.id); setPhotoAt(formatDateTime(new Date().toISOString())); }
  };
  const confirmDone = (job: Row) => {
    const at = athensInstant(when); const start = athensInstant(startWhen);
    if (!at || !start || Date.parse(start) > Date.parse(at)) { setStartError(true); return undefined; }
    setStartError(false);
    if (real) { return hold(job, { completion: { farm, jobId: job.id, at, start, note, lateReason } }); return; }
    const label = (labels.rows ?? []).find((l) => l.id === job.label_use_id);
    const c = at ? completeSprayJob(job, label, plantingsOf(job), me, at, note, new Date().toISOString(), crypto.randomUUID(), lateReason, start, anyFailed(sprays, links) ? 'unknown' : priorApps(sprays.rows ?? [], links.rows ?? [], plantingsOf(job).map((p) => String(p.id)), String(job.product_id))) : undefined;   // hata-133: the maximum is judged here too (unreadable = unknown, never 0); the worker is not asked, the owner sees the mark
    if (c?.ok) return hold(job, { writes: [{ table: 'jobs', row: c.job }, { table: 'job_spray', row: c.spray, op: 'insert' }] });
  };
  const confirmSkip = (job: Row, reason: SkipReason) => {
    const row = skipSprayJob(job, me, reason, new Date().toISOString());
    if (row) return hold(job, { writes: [{ table: 'jobs', row }] });
  };
  const saveObservation = () => {
    const row = buildObservation(parcel, kind, note, me, farm, new Date().toISOString(), crypto.randomUUID(), photoId);
    if (!row) { setObsFailed((n) => n + 1); return undefined; }   // hata-17: a missing field or kind is said out loud and focused, never a silent nothing
    setObsFailed(0);
    const entry: Held = { id: crypto.randomUUID(), at: new Date().toISOString(), writes: [{ table: 'observations', row, op: 'insert' }] };
    // hata-143c: the form is cleared only once the observation is KEPT (a refused write used to lose the note, the kind and the photo). A second tap cannot save it twice: `obs.submit` ignores a tap while the first is running.
    return holdAction(db, entry).then(() => { setNote(''); setKind(undefined); setPhotoId(undefined); setPhotoAt(''); showHeldUndo(t('worker.committed'), () => cancelHeld(db, entry.id), async () => { try { await commitHeld(db, entry.id); dataVersion.value++; } catch { /* written at the next start */ } }, HOLD_MS); });
  };

  const dataNote = (
    <details class="card worker-data" data-testid="worker-data" open={noticeSeen === false}>
      <summary data-testid="worker-data-summary">{t('worker.data.title')}</summary>
      {DATA_LINES.map((k) => <p key={k}>{t(k)}</p>)}
      {noticeSeen === false && <SaveFailed failed={ackFailed} />}
      {noticeSeen === false && <button class="btn secondary big" data-testid="worker-data-ack" onClick={() => void ackNotice()}>{t('worker.data.ack')}</button>}
    </details>
  );

  return (
    <main data-testid="worker-app">
      {!real && <DemoRibbon />}
      {lang.value === 'hi' && <p class="badge warn bi" data-testid="hi-review">{ts('lang.review')}</p>}
      <div class="worker-head">
        <h1>{t('worker.title')}</h1>
        <div class="worker-lang" data-testid="worker-lang">
          <button class="btn secondary big" data-testid="worker-lang-toggle" aria-expanded={langOpen} aria-label={t('worker.lang.change', { lang: LANG_META[lang.value].name })} onClick={() => setLangOpen(!langOpen)}><Icon name="globe" size="var(--icon-md)" /><span>{LANG_META[lang.value].name}</span></button>
          {langOpen && <div class="seg two big">{LANGS.map((l) => <button key={l} lang={l} aria-label={t(LANG_NAME[l])} aria-pressed={lang.value === l} onClick={() => { setWorkerLang(l); setLangOpen(false); }}>{LANG_META[l].name}</button>)}</div>}
        </div>
        <Bell id={`worker-${text(me.id)}`} />
      </div>
      {!online.value && <p class="chip offline-chip" data-tone="neutral" role="status" data-testid="worker-offline"><Icon name="offline" size="var(--icon-sm)" /><span>{t('sync.offline')}</span></p>}
      {refused.length > 0 && <p class="msg error" role="alert" data-testid="worker-refused"><strong>{refusedLine}</strong><br />{t('rejected.fix.tell_owner')}</p>}
      {!real && <h2>{t('worker.choose')}</h2>}
      {!real && <div class={people.length === 2 ? 'seg two big' : 'seg big'}>{people.map((w) => <button key={w.id} aria-pressed={w.id === me.id} onClick={() => workerView.value = w.id}>{text(w.name)}</button>)}</div>}
      {/* hata-65: the re-entry lines sit at the top of EVERY view (a worker who is harvesting is the person exposed); dv-22: right under the header (and the Demo-only chooser) */}
      <ReiLines lines={reiToday((parcels.rows ?? []).filter((p) => !p.deleted_at), instantOf(new Date()) ?? '', athensToday(new Date()) ?? '', plantings.rows ?? [], links.rows ?? [], sprays.rows ?? [], labels.rows ?? [], unreadable || parcels.failed)} say={ts} id="worker-rei" lineId="worker-rei-line" />
      {noticeSeen === false && dataNote}      {/* dv-22: until «Κατάλαβα» the notice is a card right under the re-entry block; afterwards it moves to the bottom (still reachable, never deleted). hata-65 stays true: the re-entry line is inside the first 812 px even with the notice open */}
      {tabId === 'harvest' && harvestSaved && <p class="msg" role="status" data-testid="worker-status-harvest">{harvestText}</p>}
      {tabId === 'jobs' && (
        <>
          <h2>{t('worker.jobs')}</h2>
          {settled && open_.length === 0 && <p class="muted" data-testid="worker-nojobs">{t('worker.noJobs')}</p>}
          {JOB_GROUPS.map(([gk, glabel]) => groups[gk].length > 0 && (<section key={gk}><h3 class={gk === 'overdue' ? 'late' : undefined} data-testid={`worker-group-${gk}`}>{t(glabel)} <span class="count">{groups[gk].length}</span></h3>
          {groups[gk].map((j) => (
            <div class={lockOf(j).state === 'none' ? 'card job' : 'card job locked'} key={j.id} data-testid="worker-job">
              {/* hata-164: the lock chip is the FIRST row of a locked card: whenever any part of the job (its name, its dose) is on screen, its lock is on screen too (in Hindi the chip is 117-159 px and used to sit under the bottom bar) */}
              {lockOf(j).state !== 'none' && <div class="ds-chip-block" role="alert" data-testid="worker-lock"><Chip tone="blocked">{lockText(lockOf(j))}</Chip></div>}
              <div class="job-lead"><span class="job-pic" data-testid="worker-what-pic"><CropIcon slug={slugOf(j)} size="var(--pic-job)" /></span><strong class="job-what-line" data-testid="worker-job-what">{whatLine(j)}{lateDay(j) !== '' && <span class="late" data-testid="worker-job-date">{lateDay(j)}</span>}</strong></div>{/* dv-32: the picture and what, where (and the day when it is not today) first; the product name is second */}
              <strong class="job-title">{nameOf(products.rows?.find((p) => p.id === j.product_id) ?? {})}</strong>
              <small class="job-dose" data-testid="worker-dose">{t('labeluse.line', { name: t('labeluse.dose'), value: doseText(j) })}</small>
              <small>{t('worker.fixed')}</small>
              {open?.job !== j.id && (
                <div class="seg two big">
                  <button class="go" data-testid="job-done" aria-disabled={doneBlocked(lockOf(j)) ? 'true' : undefined} onClick={() => { if (doneBlocked(lockOf(j))) { setLockMsg({ job: j.id, text: lockText(lockOf(j)) }); return; } setLockMsg(undefined); setWhen(athensLocalNow(new Date()) ?? ''); setOpen({ job: j.id, mode: 'done' }); }}><span aria-hidden="true">{MARK.ok}</span> {t('worker.done')}</button>
                  {!real && <button class="stop" data-testid="job-skip" onClick={() => setOpen({ job: j.id, mode: 'skip' })}><span aria-hidden="true">{MARK.no}</span> {t('worker.notdone')}</button>}
                </div>
              )}
              {lockMsg?.job === j.id && open?.job !== j.id && doneBlocked(lockOf(j)) && <div class="ds-chip-block" role="alert" data-testid="worker-lock-why"><Chip tone="blocked">{lockMsg.text}</Chip></div>}
              {open?.job === j.id && open.mode === 'done' && (
                <>
                  <label class="field">{t('worker.start')}<input class="input" type="datetime-local" value={startWhen} data-testid="worker-start" onInput={(e) => setStartWhen((e.target as HTMLInputElement).value)} /></label>
                  <StartChips end={when} value={startWhen} labelKey="worker.start" onPick={setStartWhen} />
                  {startError && <p class="msg error" role="alert" data-testid="worker-start-error">{t('worker.start.error')}</p>}
                  <label class="field">{t('worker.time')}<input class="input" type="datetime-local" value={when} data-testid="worker-time" onInput={(e) => setWhen((e.target as HTMLInputElement).value)} /></label>
                  {isLate(athensInstant(when) ?? '', new Date().toISOString()) && athensInstant(when) !== undefined && (
                    <label class="field">{t('spray.late.reason')}<input class="input" value={lateReason} autoComplete="off" data-testid="worker-late-reason" onInput={(e) => setLateReason((e.target as HTMLInputElement).value)} /></label>
                  )}
                  <label class="field">{t('worker.note')}<input class="input" value={note} autoComplete="off" data-testid="worker-note" onInput={(e) => setNote((e.target as HTMLInputElement).value)} /></label>
                  <SaveFailed failed={saveFailed} />
                  <button class="btn big" data-testid="job-confirm" onClick={() => void submit(() => confirmDone(j))} disabled={busy}>{t('worker.confirm')}</button>
                  <button class="btn secondary big" data-testid="job-back" onClick={() => setOpen(undefined)}>{t('worker.back')}</button>
                </>
              )}
              {open?.job === j.id && open.mode === 'skip' && (
                <>
                  <h2>{t('worker.skip.title')}</h2>
                  <SaveFailed failed={skip.failed} />
                  <div class="seg two big">{SKIP_REASONS.map((r) => <button key={r} data-testid={`skip-${r}`} disabled={skip.busy} onClick={() => void skip.submit(() => confirmSkip(j, r))}>{t(SKIP_KEYS[r])}</button>)}</div>
                  <button class="btn secondary big" data-testid="job-back" onClick={() => setOpen(undefined)}>{t('worker.back')}</button>
                </>
              )}
            </div>
          ))}</section>))}
          {free.length > 0 && <section data-testid="worker-board"><h2>{t('ui.board.title')}</h2>
            {free.map((j) => <div class="card job" key={j.id} data-testid="worker-free-job"><small class="job-what" data-testid="worker-free-what">{freeLine(j)}</small><strong class="job-title">{nameOf(products.rows?.find((p) => p.id === j.product_id) ?? {})}</strong>
              <button class="btn secondary big" data-testid="worker-take" disabled={claim.busy || claiming.includes(String(j.id))} onClick={() => void claim.submit(() => take(j))}>{t('ui.board.take')}</button>
              <SaveFailed failed={claim.failed && claimFor === String(j.id)} />
              {claiming.includes(String(j.id)) && <p class="msg" role="status" data-testid="worker-take-pending">{t('ui.board.pending')}</p>}
              {(takenMsg === j.id || lostClaims.has(String(j.id))) && <p class="msg error" role="alert">{t('ui.board.taken')}</p>}
            </div>)}
          </section>}
          <RecurringToday />
          <TomorrowNotes byWorker workerOnRealFarm={real} />
          {(finished.length > 0 || waiting.length > 0) && (
            <details class="card worker-done" data-testid="worker-done" open={waiting.length > 0}>
              <summary data-testid="worker-done-summary">{t('worker.doneList')} <span class="count">{finished.length + waiting.length}</span></summary>
          {waiting.map((j) => (
            <div class="card" key={j.id} data-testid="worker-waiting">{nameOf(products.rows?.find((p) => p.id === j.product_id) ?? {})}
              <small class="status-line">{t(waitingKey)}</small>
            </div>
          ))}
          {doneLine && <small class="status-line" data-testid="worker-status">{t(doneLine)}</small>}
          {finished.map((j) => (
            <div class="card" key={j.id} data-testid="worker-finished">{nameOf(products.rows?.find((p) => p.id === j.product_id) ?? {})}
              <small class="worker-finished-line">{j.status === 'done' && <CheckDraw />}{finishedLine(j)}</small>
              
            </div>
          ))}
            </details>
          )}
        </>
      )}
      {tabId === 'harvest' && <HarvestForm farmId={farm} actorId={me.id} big onDone={(saved) => { setHarvestSaved(saved); if (!saved) setTabId('jobs'); }} />}
      {tabId === 'observe' && (
        <>
          <h1 data-testid="worker-form-title">{t('worker.tab.observe')}</h1>   {/* dt-10 (49): the title is the label of the button that opened the form */}
          <h2>{t('worker.observe.parcel')}</h2>
          <div class="seg two big">{(parcels.rows ?? []).map((p) => <button key={p.id} aria-pressed={parcel === p.id} onClick={() => setParcel(p.id)}>{text(p.name)}</button>)}</div>
          <h2>{t('worker.observe.kind')}</h2>
          <div class="seg two big">{OBSERVATION_KINDS.map((k) => <button key={k} aria-pressed={kind === k} data-testid={`kind-${k}`} onClick={() => setKind(k)}><Icon name={KIND_ICONS[k]} /><span>{t(KIND_KEYS[k])}</span></button>)}</div>
          <label class="field">{t('worker.observe.note')}<input class="input" value={note} autoComplete="off" onInput={(e) => setNote((e.target as HTMLInputElement).value)} /></label>
          <input ref={photoFile} type="file" accept="image/*" capture="environment" hidden aria-hidden="true" tabIndex={-1} data-testid="observe-photo-input" onChange={(e) => void pickPhoto(e)} />
          <button class="btn shutter" data-testid="observe-photo" onClick={() => photoFile.current?.click()}><Icon name="camera" /><span>{t('worker.observe.photo')}</span></button>
          {photoId && <div class="photos" data-testid="observe-thumb"><MediaThumb id={photoId} /><Chip tone="info">{photoAt}</Chip></div>}
          {photoFailed && <p class="msg error" role="alert">{t('photos.error')}</p>}
          {obsFailed > 0 && <p class="msg error" role="alert" tabIndex={-1} data-error data-testid="observe-error">{t('ui.quick.observe.error')}</p>}
          <SaveFailed failed={obs.failed} />
          <button class="btn big" data-testid="observe-save" onClick={() => void obs.submit(() => saveObservation())} disabled={obs.busy}>{t('worker.observe.save')}</button>
        </>
      )}
      {noticeSeen === true && dataNote}
      {!real && <button class="btn secondary big" data-testid="worker-exit" onClick={() => { workerView.value = undefined; }}>{t('worker.exit')}</button>}
      {/* dv-22: no tabs. Two big buttons open the two forms; inside a form the one button «Επιστροφή» comes back (the form keeps its own save button) */}
      <div class="seg big worker-actions" data-testid="worker-actions">
        {tabId === 'jobs'
          ? ACTIONS.map(([id, key, icon]) => <button key={id} data-testid={`worker-tab-${id}`} onClick={() => { setHarvestSaved(false); setTabId(id); }}><Icon name={icon} /><span>{t(key)}</span></button>)
          : <button data-testid="worker-form-back" onClick={() => { setHarvestSaved(false); setTabId('jobs'); }}><span>{t('info.back')}</span></button>}
      </div>
    </main>
  );
}
