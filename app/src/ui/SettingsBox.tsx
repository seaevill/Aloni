import { useState } from 'preact/hooks';
import { dataVersion, db, realFarmId } from '../db';
import { t } from '../i18n';
import { putSetting } from '../repo';
import { SaveFailed } from './SaveFailed';
import { useSubmit } from './useSubmit';
import { useRead } from './useRead';
import { ErrorState } from './states';
import { Card } from './ds';
import { SOON_SETTING, parseSoonDays, soonTextOf } from '../settings/soon';

/** Άλλα → Ρυθμίσεις και σύνδεση → «Ρυθμίσεις» (the box inside that screen): how many days before a lot expires the stock screen warns (information only). */
export function SettingsBox() {
  const [text, setText] = useState('');
  const [state, setState] = useState<'idle' | 'saved' | 'error'>('idle');
  const read = useRead(async () => { const d = parseSoonDays((await db.settings.get(SOON_SETTING))?.value); setText(d.known ? String(d.value) : ''); }, []);   // hata-149 part 2: a refused read is not an empty field: the band, no field
  const guard = useSubmit(true);   // hata-143k: a refused write says so, instead of ending as an unseen rejection
  const save = async () => {
    const stored = soonTextOf(text);
    setState('idle');
    if (stored === undefined) { setState('error'); return; }
    await putSetting(db, realFarmId.value, SOON_SETTING, stored);
    dataVersion.value++;
    setState('saved');
  };
  return (
    <>
      <h2>{t('settings.title')}</h2>
      {read.failed ? <div data-testid="soon-unread"><ErrorState onRetry={read.retry} /></div> : read.loaded && <Card>
      <label class="field">{t('settings.soon')}
        <input class="input" value={text} inputMode="numeric" autoComplete="off" data-testid="soon-days" onInput={(e) => { setText((e.target as HTMLInputElement).value); setState('idle'); }} />
      </label>
      {state === 'error' && <p class="msg error" role="alert">{t('settings.error')}</p>}
      <button class="btn secondary" disabled={guard.busy} onClick={() => void guard.submit(save)}>{t('product.save')}</button>
      <SaveFailed failed={guard.failed} />
      {state === 'saved' && <p class="msg" role="status" data-testid="settings-saved">{t('settings.saved')}</p>}
      </Card>}
    </>
  );
}
