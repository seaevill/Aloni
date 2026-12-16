import { useSubmit } from './useSubmit';
import { SheetActions } from './ds';
import { SaveFailed } from './SaveFailed';
import { useState } from 'preact/hooks';
import { useRead } from './useRead';
import { ErrorState } from './states';
import { activeFarm, db } from '../db';
import { formatDate, t } from '../i18n';
import { athensToday } from '../plantings/planting';
import { addRule, dueToday, loadRules, nextOccurrence, removeRule, restoreRule, type Rule } from '../recurring/recurring';
import { Icon } from './icons/Icon';
import { showUndo } from './Toast';

// Εργασίες › «Επαναλαμβανόμενες»: a job written once («Κάθε Δευτέρα: έλεγχος χωραφιού») that comes back every week, in the owner's list and on the worker screen of the SAME phone.
// Kept on this phone per farm; the screen says so. A line the owner wrote himself: no spray, no dose, no advice.
const WEEK = ['2026-11-23', '2026-11-24', '2026-11-25', '2026-11-26', '2026-11-27', '2026-11-28', '2026-11-29'] as const;      // a known Monday…Sunday, only to get the weekday names in the screen's language
export const weekdayName = (weekday: number): string => formatDate(WEEK[weekday - 1] as string).split('\u00A0')[0] as string;

export function RecurringJobs() {
  const { busy, failed, submit } = useSubmit(true);   // hata-143i
  const gone = useSubmit(true);   // hata-143j: the remove buttons
  const farm = activeFarm.value;
  const [rules, setRules] = useState<Rule[]>([]); const [adding, setAdding] = useState(false); const [weekday, setWeekday] = useState(1); const [title, setTitle] = useState(''); const [bad, setBad] = useState(false);
  const load = async () => setRules(await loadRules(db, farm));
  const read = useRead(load, [farm]);   // hata-149 part 4: an unread list is not «no repeating jobs»: the band, not the «none» line (the writes read the list themselves)
  const today = athensToday(new Date()) ?? '';
  const save = async () => {
    if (title.trim() === '') { setBad(true); return; }
    await addRule(db, farm, { weekday, title, scope: 'all' }, crypto.randomUUID());      // a refused write throws to the guard: the form stays open with the title and says so
    setBad(false); setAdding(false); setTitle(''); await load();
  };
  return (
    <section data-testid="recurring">
      <h3>{t('ui.rec.title')}</h3>
      {read.failed && <div data-testid="rec-unread"><ErrorState onRetry={read.retry} /></div>}
      {read.loaded && rules.length === 0 && <p class="ds-muted" data-testid="rec-none">{t('ui.rec.none')}</p>}
      {read.loaded && rules.map((r) => {
        const next = nextOccurrence(r.weekday, today);
        return (
          <div class="card" key={r.id} data-testid="rec-rule">
            <strong>{t('ui.rec.every', { day: weekdayName(r.weekday) })}</strong>
            <span>{r.title}</span>
            {next !== undefined && <small data-testid="rec-next">{t('ui.rec.next', { day: formatDate(next) })}</small>}
            <button type="button" class="btn quiet" data-testid="rec-remove" disabled={gone.busy} onClick={() => void gone.submit(async () => { await removeRule(db, farm, r.id); await load(); showUndo(t('ui.removed'), async () => { await restoreRule(db, farm, r); void load(); }); })}>{t('ui.rec.remove')}</button>
          </div>
        );
      })}
      <SaveFailed failed={gone.failed} />
      {!adding && <button type="button" class="btn secondary" data-testid="rec-add" onClick={() => setAdding(true)}><span class="btn-ico" aria-hidden="true"><Icon name="plus" size="var(--icon-sm)" /></span>{t('ui.rec.add')}</button>}
      {adding && <div class="rec-form" data-testid="rec-form">
        <div class="chips" role="group" aria-label={t('ui.rec.day')}>
          {WEEK.map((_, i) => <button key={i} type="button" class="tag-btn" aria-pressed={weekday === i + 1} data-testid={`rec-day-${i + 1}`} onClick={() => setWeekday(i + 1)}>{weekdayName(i + 1)}</button>)}
        </div>
        <label class="field"><span class="ds-muted">{t('ui.rec.what')}</span><input class="input" value={title} autoComplete="off" data-testid="rec-title" onInput={(e) => setTitle((e.target as HTMLInputElement).value)} /></label>
        {bad && <p class="msg error" role="alert" data-testid="rec-error">{t('ui.rec.err')}</p>}
        <SaveFailed failed={failed} />
        <SheetActions><button type="button" class="btn" data-testid="rec-save" disabled={busy} onClick={() => void submit(save)}>{t('ui.rec.save')}</button></SheetActions>
      </div>}
      <small data-testid="rec-local">{t('ui.rec.local')}</small>
    </section>
  );
}

/** The worker screen: today's repeating jobs, read-only. */
export function RecurringToday() {
  const farm = activeFarm.value; const [rules, setRules] = useState<Rule[]>([]);
  const read = useRead(async () => setRules(await loadRules(db, farm)), [farm]);   // hata-149b: a refused read is not «nothing repeats today»: the existing band (state.error / state.retry, all four languages), never a silent nothing
  if (read.failed) return <section data-testid="rec-today-unread"><h2>{t('ui.rec.today')}</h2><ErrorState onRetry={read.retry} /></section>;
  const due = dueToday(rules, athensToday(new Date()) ?? '');
  if (!read.loaded || due.length === 0) return null;
  return (
    <section data-testid="rec-today">
      <h2>{t('ui.rec.today')}</h2>
      {due.map((r) => <div class="card" key={r.id} data-testid="rec-today-item">{r.title}</div>)}
    </section>
  );
}
