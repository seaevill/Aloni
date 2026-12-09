import { t } from '../i18n';
import { Status } from './ds';

/** One line of a to-do checklist (Ρυθμίσεις → readiness and go-live): the answer is a Status chip (icon, word and shape), not a coloured badge. «Λείπει» is a to-do (warn), never the red stop. */
export function CheckStatus({ ok }: { ok: boolean }) {
  const word = t(ok ? 'ready.ok' : 'ready.missing');
  return <Status kind={ok ? 'info' : 'warn'}>{word}</Status>;
}
