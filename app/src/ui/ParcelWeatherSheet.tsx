import { dateAfterDays } from '@aloni/rules-core';
import { formatDate, formatDateTime, t } from '../i18n';
import { formatQty, tempNumber } from '../i18n/format';
import { athensToday } from '../plantings/planting';
import { dayOf, parseDays, provenance, type Day } from '../weather/strip';
import type { Row } from '../db/schema';
import { DetailSheet, SheetFact } from './ds';
import { useWeather } from './useWeather';

const DASH = '—';
/** «8–15 °C · 2 mm · hv 30 km/h»: the day's line on the field page; a day without both temperatures has none (the caller says «no data»). */
export const dayLine = (wx: Day | undefined, withGust: boolean): string | undefined => (wx && wx.tmin !== undefined && wx.tmax !== undefined
  ? [t('wx.temp', { min: tempNumber(wx.tmin), max: tempNumber(wx.tmax) }), wx.rain !== undefined ? t('wx.rain', { mm: formatQty(wx.rain) }) : '', withGust && wx.gust !== undefined ? t('wx.gust', { kmh: formatQty(wx.gust) }) : ''].filter((x) => x !== '').join(' · ')
  : undefined);

/** dv-34: the ONE home of the 14-day forecast of a field (R5). The field page and the one «Καιρός ›» row of a crop's planting sheet open this sheet. Only days that HAVE a forecast are rows (dt-8 31); nothing is decided here. */
export function ParcelWeatherSheet({ parcel, onClose }: { parcel: Row; onClose: () => void }) {
  const weather = useWeather();
  const days = parseDays(weather.find((w) => w.parcel_id === parcel.id)?.days);
  const today = athensToday(new Date());
  const wx = dayOf(days, today ?? '');
  const source = provenance([days], Date.now());
  const dates = today ? Array.from({ length: 14 }, (_, offset) => dateAfterDays(today, offset)) : [];
  return (
    <DetailSheet heading={t('detail.weather')} onClose={onClose} testid="parcel-weather-source">
      <h3>{typeof parcel.name === 'string' ? parcel.name : ''}</h3>
      {wx ? <>
        <p>{dayLine(wx, true) ?? t('today.weather.none')}</p>
        <SheetFact name={t('wx.wind')} value={wx.wind === undefined ? undefined : t('wx.kmh', { v: formatQty(wx.wind) })} />
        <SheetFact name={t('ui.weather.source')} value={source?.names.join(', ')} unknown={t('value.unknown')} />
        <SheetFact name={t('ui.weather.issued')} value={source?.issued ? formatDateTime(source.issued) : undefined} unknown={t('ui.weather.issued.unknown')} />
      </> : <p>{t('ui.weather.none.why')}</p>}
      <ul class="crop-weather-grid">
        {dates.map((date) => {
          if (!date.known) return null;
          const day = dayOf(days, date.value);
          const temperature = day?.tmin !== undefined && day.tmax !== undefined ? t('wx.temp', { min: tempNumber(day.tmin), max: tempNumber(day.tmax) }) : DASH;
          const rain = day?.rain !== undefined ? t('wx.rain', { mm: formatQty(day.rain) }) : undefined;
          if (temperature === DASH && rain === undefined) return null;   // a day without a forecast is not a row of dashes
          return <li key={date.value} data-testid="parcel-weather-day"><time dateTime={date.value}>{formatDate(date.value)}</time><span>{temperature}</span>{rain && <span>{rain}</span>}</li>;
        })}
      </ul>
    </DetailSheet>
  );
}
