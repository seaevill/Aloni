import { t, type I18nKey } from '../i18n';
import { START_CHIPS, startBefore } from '../spray/time';

/**
 * Quick choices for the start time of a spraying: «30 minutes / 1 hour / 2 hours / 3 hours before the end time». Nothing is selected until the person taps;
 * with no usable end time the chips do nothing. The date-time box stays for any other time.
 */
export function StartChips({ end, value, labelKey, onPick }: { end: string; value: string; labelKey: I18nKey; onPick: (v: string) => void }) {
  return (
    <div class="seg two" role="group" aria-label={t(labelKey)} data-testid="start-chips">
      {START_CHIPS.map((c) => {
        const v = startBefore(end, c.minutes);
        return <button key={c.key} type="button" disabled={v === undefined} aria-pressed={v !== undefined && v === value} data-testid={c.key} onClick={() => { if (v !== undefined) onPick(v); }}>{t(c.key)}</button>;
      })}
    </div>
  );
}
