import { formatDateTime, t } from '../i18n';
import type { Wait } from '../summary/wait';

/** «Τελευταίος ψεκασμός: … · Κοπή από …» for a card: the last spraying and the waiting state, in the words the harvest screens already use (free, from a time, unknown = blocked). */
export function waitLine(w: Wait, rei?: string): string {
  if (w.unreadable) return t('cut.unknown');   // hata-132: «no spraying» would be a claim about records the phone could not read
  const last = w.lastSprayAt ? t('wait.last', { d: formatDateTime(w.lastSprayAt) }) : t('wait.none');
  if (w.state === 'planned') return [last, t('planting.status.planned')].join(' · ');
  if (w.state === 'free') return [last, rei ?? t('cut.free')].join(' · ');   // hata-50: a planting on a field with a re-entry line says that line, never «free»
  if (w.state === 'running' && w.until) return [last, t('cut.from', { d: formatDateTime(w.until) })].join(' · ');
  return [last, t('cut.unknown')].join(' · ');
}
