// The ONLY place that formats numbers (dose, quantity, area). It never rounds:
// the stored value is printed as it is, and only the decimal separator changes
// (comma in Greek/Turkish/Hindi, dot in English). No thousands separator on doses/quantities/areas: they are small, and «1.250» would be
// ambiguous next to the Greek decimal comma.
// Money (formatMoney) is the exception: it groups the thousands from text, never from a float (dt-3), and it has ONE form in every language (Greek: «1.250,50 €», hata-105),
// because the amount box (parseCents) reads only that form: what an English reader sees can be typed back.
// A value that is not a plain decimal (NaN, text, null) prints «— άγνωστο» = unknown = blocked,
// never a made-up number. Tests: app/tests/unit/format.test.ts.
import type { Decimal, Known } from '@aloni/rules-core';
import { lang, t } from './index';
import { fractionText } from '../orders/dispatch';

const PLAIN = /^-?\d+(\.\d+)?$/;
const SCI = /^(-?)(\d+)(?:\.(\d+))?e([+-]\d+)$/;

/** Plain decimal text for a finite number, without losing digits (String(1e-7) = "1e-7" is expanded by string shifting, not by rounding). */
function numberToPlain(n: number): string | null {
  if (!Number.isFinite(n)) return null;
  const s = String(n);
  const m = SCI.exec(s);
  if (!m) return s;
  const [, sign, int, frac = '', exp] = m;
  const digits = int + frac;
  const shift = parseFloat(exp) + int.length;
  if (shift <= 0) return `${sign}0.${'0'.repeat(-shift)}${digits}`;
  if (shift >= digits.length) return `${sign}${digits}${'0'.repeat(shift - digits.length)}`;
  return `${sign}${digits.slice(0, shift)}.${digits.slice(shift)}`;
}

function plain(v: string | number | null | undefined): string | null {
  if (v === null || v === undefined) return null;
  const s = typeof v === 'number' ? numberToPlain(v) : v.trim();
  return s !== null && PLAIN.test(s) ? s : null;
}

const separator = () => (lang.value === 'en' ? '.' : ',');   // Hindi too: one worker card must not show «0,1 kg/στρ.» next to «2.5» (dt-3)
const localise = (s: string) => s.replace('.', separator()).replace(/^-/, '\u2212'); // a real minus sign, not a hyphen: «−0,75»

/** A dose exactly as stored: «0.625» → «0,625», «0.250» → «0,250» (trailing zeros are kept). Only a Known<Decimal> is accepted: an unknown dose prints «— άγνωστο». */
export function formatDose(v: Known<Decimal>): string {
  // Hindi shows the dose with the Greek decimal comma, like el and tr: the worker compares it with the Greek label on the package (display only, never rounded).
  return v.known ? v.value.replace('.', lang.value === 'en' ? '.' : ',').replace(/^-/, '\u2212') : t('value.unknown');
}

/** A stock quantity or any other plain number, exactly as stored. */
export function formatQty(v: string | number | null | undefined): string {
  const s = plain(v);
  return s === null ? t('value.unknown') : localise(s);
}

/** An area in στρέμματα: 0.625 → «0,625 στρ.» (never rounded to 0,63). */
export function formatArea(v: string | number | null | undefined): string {
  const s = plain(v);
  if (s === null) return t('value.unknown');
  const unit = lang.value === 'el' || lang.value === 'hi' ? 'στρ.' : lang.value === 'tr' ? 'dönüm' : 'str.'; // the field's unit stays the Greek one for the Hindi screens
  return `${localise(s)}\u00A0${unit}`; // one line: the number never separates from the unit
}

/** Money from whole euro CENTS: 102535 → «1.025,35 €», −120000 → «−1.200,00 €» (the same in every language: the amount box reads only this form). Integer in, text out: nothing is rounded, the thousands are grouped by a string operation. `group:false` gives the plain number for an edit box. A non-integer or unsafe value prints «— άγνωστο». */
export function formatMoney(cents: number, opts: { group?: boolean } = {}): string {
  if (!Number.isSafeInteger(cents)) return t('value.unknown');
  const s = numberToPlain(cents);
  if (s === null || !/^-?\d+$/.test(s)) return t('value.unknown');
  const neg = s.startsWith('-');
  const digits = (neg ? s.slice(1) : s).padStart(3, '0');
  const whole = digits.slice(0, digits.length - 2); const frac = digits.slice(digits.length - 2);
  const shown = opts.group === false ? whole : whole.replace(/\B(?=(\d{3})+$)/g, '.');
  return `${neg ? '−' : ''}${shown},${frac}\u00A0€`;
}

/** Crates, one way everywhere: quarters as the farmer writes them (1½, ¼), any other value with its own digits (never rounded). */
export function formatCrates(n: number): string {
  const q = fractionText(n);
  return q === '' || q === String(n) && !Number.isInteger(n) ? formatQty(n) : q;
}

/** A temperature for the eye: «17 °C» (whole degrees, CUT not rounded). At or below +1 °C the decimal stays (−0,4 is never «0 °C», and a cut must never warm a frost). */
export function tempNumber(n: number): string {
  if (!Number.isFinite(n)) return t('value.unknown');
  return n <= 1 ? formatDerived(n, 1) : formatDerived(n, 0);
}
export function formatTemp(n: number): string {
  return Number.isFinite(n) ? `${tempNumber(n)}\u00A0°C` : t('value.unknown');
}

/** Display only: the trailing formulation code and the unit stay with their number («250 g/L / SC»); the stored name is unchanged. */
export function bindFormulation(name: string): string {
  return name.replace(/(\d) (g\/L|g\/kg|ml\/L|kg\/L)(?=\s|$)/g, '$1\u00A0$2').replace(/ \/ (?=[A-Z]{1,4}$)/, '\u00A0/\u00A0');
}

/** Exactly `digits` decimals for a derived number (cut, not rounded): «77,0» and «74,2» read as one family. */
export function formatFixed(n: number, digits: number): string {
  const s = numberToPlain(n);
  if (s === null) return t('value.unknown');
  const [whole, frac = ''] = s.split('.');
  return localise(`${whole}.${frac.padEnd(digits, '0').slice(0, digits)}`);
}

/** A DERIVED number for the eye (the area computed from a drawing, a percentage): the decimal text is CUT after `digits` decimals (cut, not rounded), trailing zeros dropped. Never for a dose or a stored value. */
export function formatDerived(n: number, digits: number): string {
  const s = numberToPlain(n);
  if (s === null) return t('value.unknown');
  const [whole, frac = ''] = s.split('.');
  const cut = frac.slice(0, digits).replace(/0+$/, '');
  return localise(cut === '' ? whole : `${whole}.${cut}`);
}
