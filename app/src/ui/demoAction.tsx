import { signal } from '@preact/signals';
import { useEffect } from 'preact/hooks';
import { t } from '../i18n';
import { tab, type Tab } from './nav';

/** hata-101: the Demo farm's code is a lazy chunk, so loading or removing the Demo can fail to FETCH it (no signal in the first session). That is said out loud with the existing «state.error» text, never in silence. */
const failedAt = signal<string>('');

/** Runs one Demo action. Resolves true when it worked; on a failure the message is raised on `where` and false comes back (the caller releases its button). Nothing is changed by a failed fetch. */
export async function runDemo(where: string, run: () => Promise<void>): Promise<boolean> {
  failedAt.value = '';
  try { await run(); return true; } catch { failedAt.value = where; return false; }
}

/** hata-106: the tab a finished Demo load was announced on, or '' (nothing to say). Set by the settings screen once Σήμερα is open; the text shows only there and only until the farmer goes elsewhere or a few seconds pass, so no later render says it again. */
export const demoLoaded = signal<Tab | ''>('');
const SAY_MS = 5000;
export const FRAMES = 30;      // frames Σήμερα may take to be drawn

/** The live region for it. It is in the page from the start with no text (a region that arrives together with its text is not announced by VoiceOver); the text goes into this same element. */
export function DemoLoadedLive() {
  const shown = demoLoaded.value !== '' && demoLoaded.value === tab.value;
  useEffect(() => { if (demoLoaded.value !== '' && demoLoaded.value !== tab.value) demoLoaded.value = ''; }, [tab.value, demoLoaded.value]);
  useEffect(() => { if (!shown) return undefined; const id = setTimeout(() => { demoLoaded.value = ''; }, SAY_MS); return () => clearTimeout(id); }, [shown]);
  return <div class="sr-only" role="status" data-testid="demo-loaded-live">{shown ? t('more.demoLoaded') : ''}</div>;
}

/** After the load opened Σήμερα the button that had the focus is gone: the focus goes to Σήμερα's heading (tabindex -1), unless the farmer has already put it somewhere. Waits a few frames for the screen to be drawn. */
export function focusToday(tries: number): void {
  const el = document.querySelector<HTMLElement>('main .today h1');
  if (el) { if (!document.activeElement || document.activeElement === document.body) el.focus({ preventScroll: true }); return; }
  if (tries > 0) requestAnimationFrame(() => focusToday(tries - 1));
}

export function DemoLoadError({ where }: { where: string }) {
  if (failedAt.value !== where) return null;
  return <p class="msg" role="alert" data-testid="demo-error">{t('state.error')}</p>;
}
