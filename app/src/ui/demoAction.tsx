import { signal } from '@preact/signals';
import { t } from '../i18n';

/** hata-101: the Demo farm's code is a lazy chunk, so loading or removing the Demo can fail to FETCH it (no signal in the first session). That is said out loud with the existing «state.error» text, never in silence. */
const failedAt = signal<string>('');

/** Runs one Demo action. Resolves true when it worked; on a failure the message is raised on `where` and false comes back (the caller releases its button). Nothing is changed by a failed fetch. */
export async function runDemo(where: string, run: () => Promise<void>): Promise<boolean> {
  failedAt.value = '';
  try { await run(); return true; } catch { failedAt.value = where; return false; }
}

export function DemoLoadError({ where }: { where: string }) {
  if (failedAt.value !== where) return null;
  return <p class="msg" role="alert" data-testid="demo-error">{t('state.error')}</p>;
}
