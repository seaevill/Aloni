import type { ComponentChildren } from 'preact';
import { formatDate, formatDateTime, t } from '../i18n';
import { formatQty, tempNumber } from '../i18n/format';
import { athensToday } from '../plantings/planting';
import { farmDay, provenance, type Day } from '../weather/strip';
import { Icon, type IconName } from './icons/Icon';
import { openSheet } from './nav';
import './today-v2.css';

// Σήμερα → Συνθήκες, the weather part (dv-38a, the mockup's look): four tiles for today (icon, value, caption), ONE row of five days, the source line. Every value comes from the stored weather of the parcels;
// a value that is not there says «—», never 0, and nothing is invented. The whole card opens the weather sheet; the corner button is the same entry for a keyboard and a screen reader.
const DASH = '—';
const DAY_MS = 86_400_000;
const NBSP = ' ';
const DEG = '°';
/** «Πέμ 19»: weekday and day number only (the five days sit side by side on a phone). */
const dayLabel = (iso: string): string => formatDate(iso).split(NBSP).slice(0, 2).join(NBSP);
const issuedText = (iso: string | undefined): string => (iso === undefined ? t('value.unknown') : formatDateTime(iso));
const sourceLine = (p: { names: string[]; issued: string | undefined }): string => t('wx.source', { name: p.names.join(', '), when: issuedText(p.issued) });

/** The temperature text split at its last no-break space: the numbers «0,5–15» and the unit «°C». The whole text stays «0,5–15 °C» (dt-3). */
function splitUnit(whole: string): [string, string] {
  const cut = whole.lastIndexOf(NBSP);
  return cut < 0 ? [whole, ''] : [whole.slice(0, cut), whole.slice(cut)];
}
const rangeOf = (d: Day | undefined): string | undefined => (d && d.tmin !== undefined && d.tmax !== undefined ? t('wx.temp', { min: tempNumber(d.tmin), max: tempNumber(d.tmax) }) : undefined);

interface TileProps { icon: IconName; value: ComponentChildren; caption: string; testid?: string }
function Tile({ icon, value, caption, testid }: TileProps) {
  return (
    <div class="wx-tile" data-testid="wx-tile">
      <Icon name={icon} size="var(--icon-sm)" />
      <span class="wx-val" data-testid="wx-tile-value"><strong data-testid={testid}>{value}</strong></span>
      <span class="wx-cap">{caption}</span>
    </div>
  );
}
/** A number with its small unit; a missing number is the dash alone, with no unit after it. */
const withUnit = (n: number | undefined, unit: string): ComponentChildren => (n === undefined ? DASH : <>{formatQty(n)}<small>{NBSP}{unit}</small></>);

export function WeatherStrip({ perParcel }: { perParcel: ReadonlyArray<readonly Day[]> }) {
  const today = athensToday(new Date()) ?? '1970-01-01';
  const base = Date.parse(`${today}T12:00:00Z`);
  const dates = [0, 1, 2, 3, 4].map((i) => new Date(base + i * DAY_MS).toISOString().slice(0, 10));
  const days = dates.map((d) => farmDay(perParcel, d));
  const now = days[0];
  const src = provenance(perParcel, Date.now());
  const any = days.some((d) => d !== undefined);
  const [num, unit] = splitUnit(rangeOf(now) ?? '');
  const gust = [t('ui.weather.gust'), now?.gust === undefined ? DASH : formatQty(now.gust)].join(' ');
  const open = () => openSheet('weather', 'farm');
  return (
    <div class={any ? 'wx-card full' : 'wx-card'} data-testid="weather-strip" role="button" tabIndex={0} onClick={open} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); } }}>
      {!any && <p class="wx-none" data-testid="wx-none">{t('today.weather.setup')}</p>}
      {any && (
        <div class="wx-tiles" data-testid="wx-now-line">
          <Tile icon="thermometer" testid="wx-now-temp" value={num === '' ? DASH : <>{num}<small>{unit}</small></>} caption={t('ui.today.wx.temp')} />
          <Tile icon="wind" value={withUnit(now?.wind, t('ui.weather.kmh'))} caption={gust} />
          <Tile icon="drop" value={now?.rh === undefined ? DASH : t('wx.pct', { v: formatQty(now.rh) })} caption={t('wx.humidity')} />
          <Tile icon="rain" value={withUnit(now?.rain, t('ui.weather.mm'))} caption={t('ui.today.wx.rain')} />
        </div>
      )}
      {any && (
        <div class="wx-row">
          {dates.map((date, i) => {
            const d = days[i];
            const [dn, du] = splitUnit(rangeOf(d) ?? '');
            return (
              <div class={i === 0 ? 'd today' : 'd'} key={date} data-testid="wx-day">
                <span class="dn">{dayLabel(date)}</span>
                <span class="t" data-testid="wx-temp">{dn === '' ? DASH : <>{dn}<span class="tu">{du === '' ? '' : DEG}</span></>}</span>
                <span class="r" data-testid="wx-rain">{d && d.rain !== undefined ? (d.rain === 0 ? '' : t('wx.rain', { mm: formatQty(d.rain) })) : DASH}</span>
              </div>
            );
          })}
        </div>
      )}
      {any && src && (
        <p class="wx-source" data-testid="wx-source">{sourceLine(src)}{src.stale && <strong data-testid="wx-stale"> {t('wx.stale')}</strong>}</p>
      )}
    </div>
  );
}
