import { ErrorReport } from './ErrorReport';
import { openSheet } from './nav';
import './AccountSheet';
import './AgronomistSheet';
import { useState } from 'preact/hooks';
import { db, realFarmId } from '../db';
import { t } from '../i18n';
import { EMPTY_CONTROLLER, canInviteWorkers, loadController, saveController, type Controller } from '../legal/controller';
import { BackBar } from './BackBar';
import { SaveFailed } from './SaveFailed';
import { useSubmit } from './useSubmit';
import { useRead } from './useRead';
import { ErrorState } from './states';
import { Card } from './ds';

/** Settings → Information: draft legal texts. The owner enters the data controller details once; they live in the database, never in the repo. */
export function Info({ onBack }: { onBack: () => void }) {
  const [c, setC] = useState<Controller>(EMPTY_CONTROLLER);
  const [saved, setSaved] = useState<Controller | undefined>(undefined);
  const [msg, setMsg] = useState('');
  const read = useRead(async () => { const x = await loadController(db); if (x) { setC(x); setSaved(x); } }, []);   // hata-149: a refused read is not «not set»: no fields and no Save until it has been read (the empty form would overwrite the stored details)

  const unset = t('info.controller.unset');
  const shown = (v: string | undefined) => (v && v.trim() ? v : unset);
  const set = (k: keyof Controller) => (e: Event) => setC({ ...c, [k]: (e.target as HTMLInputElement).value });
  const guard = useSubmit(true);   // hata-143k: a refused write says so (the old «saved» line is taken away first) instead of ending as an unseen rejection
  const save = async () => { setMsg(''); await saveController(db, realFarmId.value, c); setSaved(c); setMsg(t('info.controller.saved')); };
  const invite = canInviteWorkers(saved);
  const field = (k: keyof Controller, label: 'info.controller.name' | 'info.controller.address' | 'info.controller.phone', mode: 'text' | 'tel') => (
    <label class="field">{t(label)}<input class="input" value={c[k]} inputMode={mode} autoComplete="off" onInput={set(k)} /></label>
  );

  return (
    <section>
      <BackBar onBack={onBack} />
      <h1 tabIndex={-1}>{t('info.title')}</h1>
      <p class="draft" role="note">{t('info.draft')}</p>

      <h2>{t('info.controller.title')}</h2>
      <p class="muted">{t('info.controller.note')}</p>
      {read.failed ? <div data-testid="controller-unread"><ErrorState onRetry={read.retry} /></div> : read.loaded && <Card testid="info-controller">
      {field('name', 'info.controller.name', 'text')}
      {field('address', 'info.controller.address', 'text')}
      {field('phone', 'info.controller.phone', 'tel')}
      <button class="btn" disabled={guard.busy} onClick={() => void guard.submit(save)}>{t('info.controller.save')}</button>
      <SaveFailed failed={guard.failed} />
      {msg && <p class="msg" role="status">{msg}</p>}
      <p class="ds-muted" data-testid="invite-status">{invite.allowed ? t('info.invite.open') : t('info.invite.closed')}</p>
      </Card>}

      <h2>{t('info.privacy.title')}</h2>
      <Card testid="info-privacy-card">
      {read.loaded && <p data-testid="info-privacy">{t('info.privacy.body', { controller_name: shown(saved?.name), controller_address: shown(saved?.address), controller_phone: shown(saved?.phone) })}</p>}   {/* hata-149 part 2: an unread controller is not «[δεν έχει οριστεί]»: the notice is drawn once it has been read */}
      <p data-testid="info-photos">{t('ui.info.privacy.photos')}</p>
      <p data-testid="info-contacts">{t('ui.info.privacy.contacts')}</p>
      </Card>
      <button type="button" class="btn secondary" data-testid="agsheet-open" onClick={() => openSheet('agsheet', 'all')}>{t('ui.agsheet.open')}</button>
      <button type="button" class="btn secondary" data-testid="account-open" onClick={() => openSheet('account', 'all')}>{t('ui.account.open')}</button>

      <ErrorReport />

      <h2>{t('info.disclaimer.title')}</h2>
      <Card><p data-testid="info-disclaimer">{t('info.disclaimer.body')}</p></Card>

    </section>
  );
}
