import { formatDateTime, t } from '../i18n';
import { formatQty, tempNumber } from '../i18n/format';
import { athensToday } from '../plantings/planting';
import { farmDay, provenance, type Day } from '../weather/strip';
import { Icon } from './icons/Icon';
import { openSheet } from './nav';
import './today-v2.css';

// Σήμερα → the weather in ONE line (rk-1): today's range, wind with gusts, rain. The five days, the humidity and the source with its time live in the weather sheet, one tap away.
// The source with its licence and the time of the data stays under the line (CC BY needs it in view). Every value comes from the stored weather of the parcels; a value that is not there says «—», never 0, and nothing is invented. A forecast older than the stale limit says so on the line itself.
const DASH = '—';
export function WeatherStrip({ perParcel }: { perParcel: ReadonlyArray<readonly Day[]> }) {
  const now = farmDay(perParcel, athensToday(new Date()) ?? '1970-01-01');
  const src = provenance(perParcel, Date.now());
  const stale = src?.stale === true;
  const kmh = (n: number): string => t('wx.kmh', { v: formatQty(n) });
  const known: Partial<Day> | undefined = now ?? (perParcel.some((d) => d.length > 0) ? {} : undefined);   // stored weather without an entry for today: dashes, not the «put a location» prompt
  const parts = known === undefined ? [] : [
    known.tmin !== undefined && known.tmax !== undefined ? t('wx.temp', { min: tempNumber(known.tmin), max: tempNumber(known.tmax) }) : DASH,
    [known.wind === undefined ? DASH : kmh(known.wind), known.gust === undefined ? '' : [t('ui.weather.gust'), formatQty(known.gust)].join(' ')].filter(Boolean).join(' '),
    known.rain === undefined ? DASH : t('wx.rain', { mm: formatQty(known.rain) }),
  ];
  const sourceText = parts.length > 0 && src ? t('wx.source', { name: src.names.join(', '), when: src.issued === undefined ? t('value.unknown') : formatDateTime(src.issued) }) : '';
  const body = parts.length === 0
    ? <span class="wx-none" data-testid="wx-none">{t('today.weather.setup')}</span>
    : <Values parts={parts} stale={stale} />;
  return (
    <div class="wx-card" data-testid="weather-strip">
      <button type="button" class="wx-line" data-testid="weather-open" onClick={() => openSheet('weather', 'farm')}>
        <span class="sr-only">{t('today.weather')}</span>
        <Icon name="thermometer" size="var(--icon-sm)" />
        {body}
        <span aria-hidden="true" class="chev" />
      </button>
      {sourceText !== '' && <p class="wx-source" data-testid="wx-source">{sourceText}</p>}
    </div>
  );
}

/** The three parts of the line (range, wind with gusts, rain) and, after them, the word «old data» when the forecast is older than the stale limit. */
function Values({ parts, stale }: { parts: readonly string[]; stale: boolean }) {
  return <span class="wx-vals" data-testid="wx-now-line">{parts.map((p, i) => <span key={p + String(i)} data-testid={i === 0 ? 'wx-now-temp' : undefined}>{p}</span>)}{stale && <strong data-testid="wx-stale">{t('wx.stale')}</strong>}</span>;
}
