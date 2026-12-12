import { formatDate, t } from '../i18n';
import type { ReiLine } from '../summary/rei';
import { athensDayOfInstant } from '../spray/time';
import { reiText } from './ReiLines';
import { Icon } from './icons/Icon';

// op-2b (1/2): the safety lines of Σήμερα as ONE component. The caller draws it under the same gate as the cut count (loaded && holdsRead), in the same render, so no frame states a count without these lines (F2, q-2z).
// Nothing new is computed here: the lines come from reiToday and from the field the urgent line names. hata-103: every line carries data-fab-keep, so the floating «＋» never covers it (fab-keep-guard.spec.ts walks this page).
export interface Urgent { state: 'unknown' | 'from'; parcel: string; at: string; crop: string }
const MARK = { unknown: 'lock', from: 'clock' } as const;   // drawn icons by state (a word always sits next to them: colour is never the only signal)

export function SafetyBlock({ rei, urgent, onWhy }: { rei: readonly ReiLine[]; urgent: Urgent | undefined; onWhy: () => void }) {
  return (
    <>
      {rei.length > 0 && (
        <div class="rei-today" data-testid="rei-today" aria-label={t('rei.today.aria')}>
          {rei.map((l) => <div class="cond-line" key={l.parcelId} data-testid="rei-line" data-fab-keep data-state={l.state}><span class="badge blocked">{reiText(l, t)}</span></div>)}
        </div>
      )}
      {urgent && (
        <div class="cond-line urgent-line" data-testid="urgent" data-fab-keep aria-label={t('today.urgent')}>
          <span aria-hidden="true"><Icon name={MARK[urgent.state]} /></span>
          <strong>{urgent.state === 'unknown' ? t('today.urgent.unknown', { parcel: urgent.parcel }) : t('today.urgent.wait', { d: formatDate(athensDayOfInstant(urgent.at)), crop: urgent.crop, parcel: urgent.parcel })}</strong>
          <button type="button" class="btn quiet" data-testid="urgent-action" onClick={onWhy}>{t('today.urgent.action')}</button>
        </div>
      )}
    </>
  );
}
