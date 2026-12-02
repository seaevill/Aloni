import { t } from '../../i18n';
import { formatQty } from '../../i18n/format';
import { barSlots, weekScale, type Week } from './dataviz';

const NBSP = ' ';

/** One big number (44 or 24): label above, value, unit joined to it by a no-break space. A missing value is «άγνωστο» in muted 22/700: never 0 and never a lone dash. `value` is already formatted by the caller. */
export function BigNum({ value, unit, caption, size = 'big' }: { value: string | undefined; unit?: string; caption: string; size?: 'big' | 'small' }) {
  const known = value !== undefined && value !== '';
  const shown = known ? value : t('ui.unknown');
  return (
    <div class="ds-bignum" data-size={size} data-known={known ? 'yes' : 'no'}>
      <span class="ds-bignum-caption">{caption}</span>
      <span class="ds-bignum-value">{shown}{known && unit !== undefined && <>{NBSP}<span class="ds-bignum-unit">{unit}</span></>}</span>
    </div>
  );
}

const BARS_W = 120; const BARS_H = 32;
/** The stat tile (dv-16): the label on top, the big value (unit joined to it), and, only when `bars` is given, seven bars of the last seven days with a REQUIRED text line under them (the bars never stand alone). A missing value is «άγνωστο», never 0 and never a dash; a day nobody logged has a slot but no bar. */
export function StatTile({ caption, value, unit, size, bars, barsCaption, testid }: { caption: string; value: string | undefined; unit?: string; size?: 'big' | 'small'; bars?: ReadonlyArray<number | null>; barsCaption?: string; testid?: string }) {
  const slots = bars === undefined ? undefined : barSlots(bars, BARS_W, BARS_H);
  return (
    <figure class="ds-stat" data-testid={testid}>
      <BigNum caption={caption} value={value} {...(unit === undefined ? {} : { unit })} {...(size === undefined ? {} : { size })} />
      {slots !== undefined && (
        <svg viewBox={`0 0 ${BARS_W} ${BARS_H}`} width={BARS_W} height={BARS_H} aria-hidden="true" focusable="false">
          {slots.map((b, i) => (
            <g key={i} class="ds-stat-slot" data-known={b === undefined ? 'no' : 'yes'}>
              {b === undefined
                ? <rect x={i * (BARS_W / slots.length)} y={BARS_H - 1} width={BARS_W / slots.length - 4} height="1" class="ds-stat-gap" />
                : <rect x={b.x} y={b.y} width={b.w} height={b.h} rx="2" class="ds-stat-bar" />}
            </g>
          ))}
        </svg>
      )}
      {slots !== undefined && barsCaption !== undefined && <figcaption>{barsCaption}</figcaption>}
    </figure>
  );
}

const hatchId = (i: number): string => `ds-hatch-${i}`;
export interface WeekBar extends Week { name: string }
/** Orders against supply, one row per week. The bar is ELIGIBLE supply only; held/unknown supply is a separate hatched segment labelled «άγνωστο» and is never added to it. hata-79: the row states the two facts in words (orders, eligible) and never a gap: no shortfall/surplus number, no «λείπουν», until Bora picks the gap formula (council, PR #923). */
export function WeekBars({ weeks }: { weeks: readonly WeekBar[] }) {
  const scale = weekScale(weeks);
  if (scale === undefined) return <p class="ds-muted" data-testid="weekbars-empty">{t('ui.week.nodata')}</p>;
  const pct = (v: number): string => `${(v / scale) * 100}%`;
  return (
    <div class="ds-weeks">
      {weeks.map((w, i) => {
        const hatch = hatchId(i);
        const unknownFrom = w.eligible === null ? undefined : pct(w.eligible);   // the hatched part starts where the eligible bar ends (undefined = at the left edge)
        return (
          <div class="ds-week" key={w.name} data-testid="week">
            <span class="ds-week-caption">{w.name}</span>
            {/* the track is an SVG so the widths are attributes, never inline styles (tokens.test); 100 % = the largest known number of all weeks */}
            <svg class="ds-week-track" width="100%" height="56" aria-hidden="true" focusable="false">
              <defs><pattern id={hatch} width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="6" class="ds-hatch-line" /></pattern></defs>
              {w.eligible !== null && <rect x="0" y="30" width={pct(w.eligible)} height="24" rx="8" class="ds-week-bar" data-testid="week-eligible" />}
              {w.unknown !== null && <rect x={unknownFrom} y="30" width={pct(w.unknown)} height="24" rx="8" fill={`url(#${hatch})`} class="ds-week-hatch" data-testid="week-unknown" />}
              {w.orders !== null && <g data-testid="week-orders"><rect x={pct(w.orders)} y="16" width="3" height="40" class="ds-week-mark" /><text x={pct(w.orders)} y="12" text-anchor="middle" class="ds-week-num">{formatQty(w.orders)}</text></g>}
            </svg>
            {w.unknown !== null && <small class="ds-week-note">{t('ui.week.unknown')}</small>}
            {(w.orders !== null || w.eligible !== null) && (
              <span class="ds-week-facts" data-testid="week-facts">
                {w.orders !== null && <span data-testid="week-fact-orders">{t('ui.week.orders', { n: formatQty(w.orders) })}</span>}
                {w.eligible !== null && <span data-testid="week-fact-eligible">{t('ui.week.eligible', { n: formatQty(w.eligible) })}</span>}
              </span>
            )}
          </div>
        );
      })}
    </div>
  );
}

export interface WeatherDay { name: string; tmax?: string; tmin?: string; rain?: string; wind?: string }
/** A compact table of days. A day with NO values shows «άγνωστο» ONCE for the whole row (not in every cell); a missing single value is simply left out. */
export function WeatherStrip({ days }: { days: readonly WeatherDay[] }) {
  return (
    <table class="ds-weather" data-testid="ds-weather">
      <tbody>
        {days.map((d) => {
          const none = d.tmax === undefined && d.tmin === undefined && d.rain === undefined && d.wind === undefined;
          return none
            ? <tr key={d.name} data-known="no"><th scope="row">{d.name}</th><td colSpan={4} class="ds-unknown">{t('ui.unknown')}</td></tr>
            : <tr key={d.name} data-known="yes"><th scope="row">{d.name}</th><td>{d.tmax}</td><td>{d.tmin}</td><td>{d.rain}</td><td>{d.wind}</td></tr>;
        })}
      </tbody>
    </table>
  );
}
