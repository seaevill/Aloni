import { useState } from 'preact/hooks';
import { t } from '../i18n';
import { formatQty, tempNumber } from '../i18n/format';
import { DEMO_HOURS, compass, type DemoHour } from '../weather/hourly-demo';
import { SheetFact } from './ds/DetailSheet';
import { Icon } from './icons/Icon';
import './weather-hours.css';

// Demo only: the hours of a day drawn from the fictional hourly data (weather/hourly-demo.ts), the temperature spread between the day's lowest and highest. It is labelled as demo data; the real farm never shows it.
// Tapping an hour opens its readings under it (one at a time): measurements only, no verdict about spraying and nothing said about disease. A reading the data does not have is written «—», never 0.
const pad = (h: number): string => String(h).padStart(2, '0');
// the keys are spelled out (a dead-key check reads the source for quoted keys)
const POINT = { n: 'ui.weather.dir.n', ne: 'ui.weather.dir.ne', e: 'ui.weather.dir.e', se: 'ui.weather.dir.se', s: 'ui.weather.dir.s', sw: 'ui.weather.dir.sw', w: 'ui.weather.dir.w', nw: 'ui.weather.dir.nw' } as const;
const withUnit = (n: number | undefined, f: (v: string) => string): string | undefined => (n === undefined ? undefined : f(formatQty(n)));

function HourDetail({ id, hour, temp }: { id: string; hour: DemoHour; temp: string }) {
  const dash = t('ui.weather.dash');
  const rows: Array<[string, string, string | undefined]> = [
    ['temp', t('ui.weather.temp'), temp],
    ['wind', t('wx.wind'), withUnit(hour.wind, (v) => t('wx.kmh', { v }))],
    ['dir', t('ui.weather.dir'), hour.dir === undefined ? undefined : t('ui.weather.dir.value', { c: t(POINT[compass(hour.dir)]), deg: formatQty(hour.dir) })],
    ['gust', t('ui.weather.gust'), withUnit(hour.gust, (v) => t('wx.kmh', { v }))],
    ['rh', t('wx.humidity'), withUnit(hour.rh, (v) => t('wx.pct', { v }))],
    ['pop', t('ui.weather.pop'), withUnit(hour.pop, (v) => t('wx.pct', { v }))],
    ['mm', t('ui.weather.rain.hour'), withUnit(hour.mm, (v) => t('wx.rain', { mm: v }))],
  ];
  return (
    <div class="card hour-detail" id={id} role="group" aria-label={t('ui.weather.hour.group', { h: pad(hour.h) })} data-testid="weather-hour-detail">
      {rows.map(([key, name, value]) => <div key={key} data-testid={`hd-${key}`}><SheetFact name={name} value={value} unknown={dash} /></div>)}
      {rows.some((r) => r[2] === undefined) && <p class="ds-muted">{t('ui.weather.dash.note')}</p>}
    </div>
  );
}

function HourRow({ hour, tmin, tmax, on, toggle }: { hour: DemoHour; tmin: number; tmax: number; on: boolean; toggle: () => void }) {
  const temp = t('ui.weather.deg', { v: tempNumber(tmin + (tmax - tmin) * hour.tenth / 10) });
  const id = `weather-hour-${hour.h}`;
  return (
    <div>
      <button type="button" class="card hour-row hour-btn" data-testid="weather-hour" aria-expanded={on} aria-controls={id} onClick={(e) => { e.currentTarget.focus(); toggle(); }}>
        <strong>{t('ui.weather.hour', { h: pad(hour.h) })}</strong>
        <span>{temp}</span>
        <Icon name="chevron" />
      </button>
      {on && <HourDetail id={id} hour={hour} temp={temp} />}
    </div>
  );
}

export function DemoHourly({ tmin, tmax }: { tmin: number; tmax: number }) {
  const [open, setOpen] = useState<number | undefined>(undefined);
  return (
    <section data-testid="weather-hourly-demo">
      <h3>{t('ui.weather.hourly')}</h3>
      <p class="ds-muted">{t('ui.weather.hourly.demo')}</p>
      {DEMO_HOURS.map((hour) => <HourRow key={hour.h} hour={hour} tmin={tmin} tmax={tmax} on={open === hour.h} toggle={() => setOpen(open === hour.h ? undefined : hour.h)} />)}
    </section>
  );
}
