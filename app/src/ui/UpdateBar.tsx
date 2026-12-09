import { useEffect } from 'preact/hooks';
import { t } from '../i18n';
import { applyNow, dbBlocked, needRefresh, offlineReady } from '../pwa/update';
import { noteLive } from './Toast';

/** The «ready offline» note shows for this long, then goes by itself. */
const OFFLINE_NOTE_MS = 4000;

/** A new version waits (apply by tapping), the app is ready offline (a short note that floats over the screen and never moves the content: it appears at a moment the person did not choose), or another tab blocks the database. */
export function UpdateBar() {
  useEffect(() => {
    if (!offlineReady.value) return undefined;
    const dismiss = () => { offlineReady.value = false; };
    const timer = setTimeout(dismiss, OFFLINE_NOTE_MS);
    // a touch anywhere clears it (it never takes the touch: pointer-events none). It clears when the touch ENDS (click, or pointercancel when the touch became a scroll), not when it starts: on the worker screen the note holds room open at the
    // page end (styles.css, hata-99), and giving that room back on POINTERDOWN shrank the page under a finger that was still down, so the release landed beside the button (q-2k)
    document.addEventListener('click', dismiss, { capture: true, once: true });
    document.addEventListener('pointercancel', dismiss, { capture: true, once: true });
    return () => { clearTimeout(timer); document.removeEventListener('click', dismiss, { capture: true }); document.removeEventListener('pointercancel', dismiss, { capture: true }); };
  }, [offlineReady.value]);
  const noteShown = offlineReady.value && !needRefresh.value;
  useEffect(() => { noteLive.value = noteShown ? t('pwa.offline') : ''; return () => { noteLive.value = ''; }; }, [noteShown]);   // dv-23: role="note" is read by no screen reader; the one live region says it
  return (
    <>
      {needRefresh.value && (
        <p class="chip calm update-bar" role="status" data-testid="update-bar">
          <span>{t('pwa.update')}</span>
          <button class="btn secondary" data-testid="update-apply" onClick={applyNow}>{t('pwa.update.apply')}</button>
        </p>
      )}
      {noteShown && (
        <p class="chip calm offline-note" data-testid="offline-ready">{t('pwa.offline')}</p>
      )}
      {dbBlocked.value !== undefined && <p class="chip" role="alert" data-testid="db-blocked">{t('pwa.blocked')}</p>}
    </>
  );
}
