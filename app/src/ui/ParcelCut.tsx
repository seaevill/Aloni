import { useState } from 'preact/hooks';
import { SheetActions } from './ds';
import { activeFarm, db } from '../db';
import { formatDate, t, type I18nKey } from '../i18n';
import { formatQty } from '../i18n/format';
import { athensToday } from '../plantings/planting';
import { CUT_METHODS, addCut, removeCut, resprout, type CutMethod, type CutRecord } from '../cuts/cuts';
import { Icon } from './icons/Icon';
import { SaveFailed } from './SaveFailed';
import { useSubmit } from './useSubmit';
import './parcel-cut.css';

// Χωράφι › «Κοπή / καθαρισμός»: one tap to record that the parcel was cut or cleaned (e.g. wild chicory shredded with the tractor); the counter «νέα βλάστηση: ημέρα N» counts from that day.
// Kept on this phone for now (the screen says so). Information only: no advice about watering, feeding or spraying.
export const METHOD_KEYS: Record<CutMethod, I18nKey> = { shredder: 'ui.cut.method.shredder', hand: 'ui.cut.method.hand', other: 'ui.cut.method.other' };

export function ParcelCut({ parcelId, cuts, onChange }: { parcelId: string; cuts: readonly CutRecord[]; onChange: () => void }) {
  const today = athensToday(new Date()) ?? '1970-01-01';
  const [open, setOpen] = useState(false); const [method, setMethod] = useState<CutMethod>('shredder'); const [day, setDay] = useState(today);
  const { busy, failed, submit } = useSubmit(true);   // hata-143j: a refused write used to be swallowed; the form stays open with what was chosen and says so
  const undoing = useSubmit(true);   // hata-143k: «Αναίρεση» of the last cut says so too when its write is refused (the cut stays, the button stays)
  const sprout = resprout(cuts, parcelId, today);
  const save = async () => { await addCut(db, activeFarm.value, { parcel_id: parcelId, day, method }, crypto.randomUUID()); setOpen(false); onChange(); };   // the Save button is disabled for a bad day, so a throw here is a refused write
  const mine = cuts.filter((c) => c.parcel_id === parcelId).sort((a, b) => b.day.localeCompare(a.day));
  return (
    <section class="card parcel-cut-card" data-testid="parcel-cut">
      <h3 class="icon-head"><Icon name="cut" />{t('ui.cut.title')}</h3>
      {sprout ? <>
        <p data-testid="cut-last"><strong>{formatDate(sprout.day)}</strong>{t('ui.cut.sep', { method: t(METHOD_KEYS[sprout.method]) })}</p>
        {sprout.n >= 1 && <p data-testid="cut-sprout">{t('ui.cut.sprout', { n: formatQty(sprout.n) })}</p>}
      </> : <p class="muted" data-testid="cut-none">{t('ui.cut.none')}</p>}
      {!open && <button type="button" class="btn secondary" data-testid="cut-open" onClick={() => setOpen(true)}><span class="btn-ico" aria-hidden="true"><Icon name="cut" size="var(--icon-md)" /></span>{t('ui.cut.add')}</button>}
      {open && <div class="parcel-cut-form" data-testid="cut-form">
        <div class="chips" role="group" aria-label={t('ui.cut.method')}>
          {CUT_METHODS.map((m) => <button key={m} type="button" class="tag-btn" aria-pressed={method === m} data-testid={`cut-method-${m}`} onClick={() => setMethod(m)}>{t(METHOD_KEYS[m])}</button>)}
        </div>
        <label class="field"><span class="ds-muted">{t('ui.cut.date')}</span><input class="input" type="date" max={today} value={day} data-testid="cut-day" onInput={(e) => setDay((e.target as HTMLInputElement).value)} /></label>
        <SaveFailed failed={failed} />
        <SheetActions><button type="button" class="btn" data-testid="cut-save" disabled={busy || day === '' || day > today} onClick={() => void submit(save)}>{t('ui.cut.save')}</button></SheetActions>
      </div>}
      {mine.length > 0 && <>
        <SaveFailed failed={undoing.failed} />
        <button type="button" class="btn quiet" data-testid="cut-undo" disabled={undoing.busy} onClick={() => void undoing.submit(async () => { await removeCut(db, activeFarm.value, (mine[0] as CutRecord).id); onChange(); })}>{t('ui.cut.undo')}</button>
      </>}
      <small data-testid="cut-local">{t('ui.cut.local')}</small>
    </section>
  );
}
