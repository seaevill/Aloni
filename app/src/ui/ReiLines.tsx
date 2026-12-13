import { formatDateTime, t, type I18nKey } from '../i18n';
import type { ReiLine } from '../summary/rei';

/** lp-12: `dEl` is the same date in Greek; `ts` puts it in the Greek half under a Hindi line, so each language line carries its own date style. */
const runningParams = (until: string) => ({ d: formatDateTime(until), dEl: formatDateTime(until, new Date(), 'el') });

type Say = (key: I18nKey, params?: Record<string, string | number>) => string;

/** «Πευκάκια · Επανείσοδος έως Σάβ 21 Νοε, 09:00» / «Πευκάκια · Επανείσοδος: άγνωστο». The time only exists for a signed label (reiToday decides); this only draws it. */
export const reiText = (l: ReiLine, say: Say): string => [l.parcel, l.state === 'running' ? say('rei.today.running', runningParams(l.until)) : say('rei.today.unknown')].filter((x) => x !== '').join(' · ');

/** hata-50: the same words without the field name, for a row that already names the field. */
export const reiWhen = (l: ReiLine, say: Say): string => (l.state === 'running' ? say('rei.today.running', runningParams(l.until)) : say('rei.today.unknown'));

/** The red re-entry lines, one per field: the owner's Σήμερα and the worker's page draw the SAME rows from the same lock (ev-24, tp-1). `say` is t on the owner's screen and ts (Hindi + Greek original) on the worker's. */
export function ReiLines({ lines, say, id, lineId }: { lines: readonly ReiLine[]; say: Say; id: string; lineId: string }) {
  if (lines.length === 0) return null;
  return (
    <section class="rei-today" data-testid={id} aria-label={t('rei.today.aria')}>
      {lines.map((l) => <div class="card" key={l.parcelId} data-testid={lineId} data-state={l.state}><span class="badge blocked bi">{reiText(l, say)}</span></div>)}
    </section>
  );
}
