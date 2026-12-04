import { t } from '../i18n';

/** hata-143: said out loud when a save was refused by the phone's storage. The form is still open with everything the person typed; nothing was written. (The existing generic text; a dedicated «not saved» wording is Bora's call.) */
export function SaveFailed({ failed }: { failed: boolean }) {
  return failed ? <p class="msg error" role="alert" data-testid="save-failed">{t('state.error')}</p> : null;
}
