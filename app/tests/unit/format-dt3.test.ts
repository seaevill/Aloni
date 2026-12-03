import { afterEach, describe, expect, it } from 'vitest';
import { fmtDay, fmtDayTime, lang, t } from '../../src/i18n';
import { bindFormulation, formatCrates, formatArea, formatDerived, formatFixed, formatMoney, formatQty, formatTemp } from '../../src/i18n/format';

afterEach(() => { lang.value = 'el'; });
const NB = ' ';

describe('dt-3 money: thousands dots, built from text (no float)', () => {
  it.each([
    [100000, '1.000,00\u00A0€'], [-120000, '−1.200,00\u00A0€'], [102535, '1.025,35\u00A0€'], [515395, '5.153,95\u00A0€'],
    [99999, '999,99\u00A0€'], [100000000, '1.000.000,00\u00A0€'], [5, '0,05\u00A0€'], [0, '0,00\u00A0€'], [-5, '−0,05\u00A0€'],
  ])('el %i → %s', (cents, out) => expect(formatMoney(cents)).toBe(out));
  it('hata-105: money has ONE form in every language (Greek: «1.025,35 €»), so what an English or Turkish reader sees types back', () => {
    for (const l of ['el', 'en', 'tr', 'hi'] as const) {
      lang.value = l;
      expect(formatMoney(102535), l).toBe('1.025,35\u00A0€'); expect(formatMoney(-120000), l).toBe('−1.200,00\u00A0€'); expect(formatMoney(5), l).toBe('0,05\u00A0€');
    }
  });
  it('hata-105: doses, quantities and areas keep the English dot (only money is one form)', () => {
    lang.value = 'en'; expect(formatQty(2.5)).toBe('2.5'); expect(formatArea('0.625')).toBe('0.625\u00A0str.');
  });
  it('an edit box gets the plain number back (no grouping dots to mis-parse)', () => {
    expect(formatMoney(102535, { group: false })).toBe('1025,35\u00A0€');
  });
  it('a non-integer is unknown, never a made-up amount', () => { expect(formatMoney(10.5)).toBe('— άγνωστο'); });
});

describe('dt-3 crates: one formatter', () => {
  it('quarters print as the farmer writes them, everywhere', () => {
    expect(formatCrates(1.5)).toBe('1½'); expect(formatCrates(56.5)).toBe('56½'); expect(formatCrates(0.25)).toBe('¼'); expect(formatCrates(6)).toBe('6');
  });
  it('a value that is not a multiple of a quarter keeps its digits (never rounded)', () => { expect(formatCrates(0.1)).toBe('0,1'); });
});

describe('dt-3 Hindi uses the decimal comma for every number', () => {
  it('quantity next to dose', () => { lang.value = 'hi'; expect(formatQty(2.5)).toBe('2,5'); expect(formatQty('0.1')).toBe('0,1'); });
  it('English keeps the dot', () => { lang.value = 'en'; expect(formatQty(2.5)).toBe('2.5'); });
});

describe('dt-3 days: one style «Δευ 23 Νοε», the date never splits', () => {
  it('fmtDay', () => { expect(fmtDay('2026-11-23')).toBe(`Δευ${NB}23${NB}Νοε`); });
  it('fmtDayTime on another day: day and time', () => {
    expect(fmtDayTime('2026-11-23T07:00:00Z', new Date('2026-11-30T10:00:00Z'))).toBe(`Δευ${NB}23${NB}Νοε, 09:00`);
  });
  it('fmtDayTime on TODAY (Athens): the time only', () => {
    expect(fmtDayTime('2026-11-30T07:00:00Z', new Date('2026-11-30T10:00:00Z'))).toBe('09:00');
  });
  it('Athens midnight: 22:30Z on the 29th is already the 30th in Athens', () => {
    expect(fmtDayTime('2026-11-29T22:30:00Z', new Date('2026-11-30T05:00:00Z'))).toBe('00:30');
    expect(fmtDayTime('2026-11-29T21:30:00Z', new Date('2026-11-30T05:00:00Z'))).toBe(`Κυρ${NB}29${NB}Νοε, 23:30`);
  });
  it('an unusable value is unknown', () => { expect(fmtDayTime('nope', new Date())).toBe('— άγνωστο'); });
});

describe('dt-3 temperature: «°C», whole degrees, but never hide a frost', () => {
  it.each([[17.2, `17${NB}°C`], [15.99, `15${NB}°C`], [3, `3${NB}°C`], [1.4, `1${NB}°C`]])('%s → %s', (n, out) => expect(formatTemp(n)).toBe(out));
  it('−1…+1 °C is not rounded and the minus sign stays: −0,4 is never «0 °C»', () => {
    expect(formatTemp(-0.4)).toBe(`−0,4${NB}°C`); expect(formatTemp(0.4)).toBe(`0,4${NB}°C`); expect(formatTemp(-1)).toBe(`−1${NB}°C`); expect(formatTemp(0)).toBe(`0${NB}°C`); expect(formatTemp(1)).toBe(`1${NB}°C`);
    expect(formatTemp(-0.4)).not.toBe(`0${NB}°C`);
  });
  it('below −1 the decimal stays too (a cut that warms a frost would be wrong)', () => { expect(formatTemp(-1.5)).toBe(`−1,5${NB}°C`); expect(formatTemp(-7.25)).toBe(`−7,2${NB}°C`); });
  it('English decimal dot; unknown is unknown', () => { lang.value = 'en'; expect(formatTemp(-0.4)).toBe(`−0.4${NB}°C`); expect(formatTemp(Number.NaN)).toBe(t('value.unknown')); });
});

describe('dt-3 derived volumes: one precision', () => {
  it('fixed decimals: 77 and 74,2 both show one decimal', () => { expect(formatFixed(77, 1)).toBe('77,0'); expect(formatFixed(74.2, 1)).toBe('74,2'); expect(formatDerived(77, 1)).toBe('77'); });
});

describe('dt-3 formulation code stays with its number', () => {
  it('display only: non-breaking spaces before the trailing code and between number and unit', () => {
    expect(bindFormulation('Αζοξυστροβίνη 250 g/L / SC')).toBe(`Αζοξυστροβίνη 250${NB}g/L${NB}/${NB}SC`);
    expect(bindFormulation('Διφενοκοναζόλη 25% / EC')).toBe(`Διφενοκοναζόλη 25%${NB}/${NB}EC`);
    expect(bindFormulation('Kocide 2000')).toBe('Kocide 2000');
  });
});
