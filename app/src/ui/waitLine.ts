import { formatDateTime, t } from '../i18n';
import type { Wait } from '../summary/wait';

/** «Τελευταίος ψεκασμός: … · Κοπή από …» for a card: the last spraying and the waiting state, in the words the harvest screens already use (free, from a time, unknown = blocked). */
export function waitLine(w: Wait, rei?: string): string {
  const line = (...parts: string[]): string => {   // hata-191: a re-entry line of the field is said on every readable branch
    const head = parts.join(' · ');
    return rei ? `${head}${head.endsWith('.') ? ' ' : ' · '}${rei}` : head;   // the «unknown» sentence ends with a full stop: no «. · »
  };
  if (w.unreadable) return t('cut.unknown');   // hata-132: «no spraying» would be a claim about records the phone could not read; the re-entry line would only repeat «άγνωστο»
  const last = w.lastSprayAt ? t('wait.last', { d: formatDateTime(w.lastSprayAt) }) : t('wait.none');
  if (w.state === 'planned') return line(last, t('planting.status.planned'));
  if (w.state === 'free') return rei ? line(last) : line(last, t('cut.free'));   // hata-50: a planting on a field with a re-entry line says that line, never «free»
  if (w.state === 'running' && w.until) return line(last, t('cut.from', { d: formatDateTime(w.until) }));
  return line(last, t('cut.unknown'));
}
