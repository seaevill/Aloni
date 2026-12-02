// ev-38: after a refusal for conflict the phone shows the SERVER's version of the record; what the person typed survives only inside the refused op. This lists the fields that differ, in the farmer's words:
// only fields that have an existing Greek label are shown (a field without one stays hidden, never a raw column name), values go through the app's own formatters (Greek decimal comma, the app's date format,
// never rounded), and the bookkeeping (who wrote it, when, archive marks, sign-offs) is never listed.
import { formatDate, t, type I18nKey } from '../i18n';
import { formatArea, formatQty } from '../i18n/format';
import { CONFLICT_CODE } from './marks';

// Own small tables, not imports of the forms: this module is part of the first-load JavaScript (the budget is nearly full), the forms are not. tests/unit/ev38-conflict-typed.test.ts keeps them equal to the forms'.
export const NOT_ON_LABEL_CODE = 'not_on_label';
export const STATUS_WORDS: Record<string, I18nKey> = { planned: 'planting.status.planned', growing: 'planting.status.growing', harvesting: 'planting.status.harvesting', finished: 'planting.status.finished' };
export const TOPO_WORDS: Record<string, I18nKey> = { plain: 'parcel.topo.plain', slope: 'parcel.topo.slope', coast: 'parcel.topo.coast' };

export interface TypedField { label: string; typed: string; now: string }

type Fmt = 'text' | 'area' | 'date' | 'qty' | 'label_qty' | 'map' | 'status' | 'topo' | 'product_type' | 'product_unit' | 'dose_kind' | 'dose_unit';
interface Spec { label: I18nKey; fmt: Fmt }
const S = (label: I18nKey, fmt: Fmt = 'text'): Spec => ({ label, fmt });
/** table → column → label and format. A column that is not here is not shown. */
const FIELDS: Record<string, Record<string, Spec>> = {
  parcels: { name: S('parcel.name'), area_str: S('parcel.area', 'area'), topo_class: S('edit.f.topo', 'topo'), opekepe_code: S('edit.f.osde'), boundary: S('edit.f.boundary', 'map') },
  plantings: { sown_on: S('edit.f.sown', 'date'), status: S('edit.f.status', 'status'), variety: S('edit.f.variety'), lot_label: S('edit.f.lot') },
  workers: { name: S('workers.name') },
  products: { name: S('product.name'), reg_no: S('product.regNo'), type: S('product.type.title', 'product_type'), unit: S('product.unit.title', 'product_unit') },
  customers: { name: S('ui.cust.name'), phone: S('ui.cust.phone'), note: S('ui.cust.note') },
  label_uses: {
    dose_min: S('labeluse.dose.min', 'label_qty'), dose_max: S('labeluse.dose.max', 'label_qty'), phi_days: S('labeluse.phi', 'label_qty'), rei_hours: S('labeluse.rei', 'label_qty'), max_apps: S('labeluse.maxApps', 'label_qty'),
    dose_kind: S('labeluse.kind.title', 'dose_kind'), dose_unit: S('labeluse.unit.title', 'dose_unit'), target: S('labeluse.target'), source: S('labeluse.source'),
  },
};

const raw = (v: unknown): string => (v === null || v === undefined ? '' : typeof v === 'string' ? v : JSON.stringify(v));
const key = (k: I18nKey | undefined): string => (k === undefined ? t('value.unknown') : t(k));   // a code with no Greek word is never printed
const pick = (map: Record<string, I18nKey>, v: string): string => key(map[v]);

function show(fmt: Fmt, v: unknown): string {
  const s = raw(v);
  if (s === '') return t('value.unknown');
  switch (fmt) {
    case 'area': return formatArea(s);
    case 'date': return formatDate(s);
    case 'qty': return formatQty(s);
    case 'label_qty': return s === NOT_ON_LABEL_CODE ? t('labeluse.notOnLabel') : formatQty(s);   // a dose as stored, with the comma, never rounded
    case 'map': return t('map.has');
    case 'status': return pick(STATUS_WORDS, s);
    case 'topo': return pick(TOPO_WORDS, s);
    case 'product_type': return pick({ fungicide: 'product.type.fungicide', insecticide: 'product.type.insecticide', herbicide: 'product.type.herbicide', fertiliser: 'product.type.fertiliser', other: 'product.type.other' }, s);
    case 'product_unit': return pick({ L: 'product.unit.l', kg: 'product.unit.kg' }, s);
    case 'dose_kind': return pick({ single: 'labeluse.kind.single', range: 'labeluse.kind.range' }, s);
    case 'dose_unit': return pick({ 'ml/str': 'labeluse.unit.ml_str', 'g/str': 'labeluse.unit.g_str', 'l/str': 'labeluse.unit.l_str', 'kg/str': 'labeluse.unit.kg_str', 'ml/100l': 'labeluse.unit.ml_100l', 'g/100l': 'labeluse.unit.g_100l' }, s);
    default: return s;
  }
}

const cap = (s: string): string => s.charAt(0).toUpperCase() + s.slice(1);   // `edit.f.*` labels are lowercase (they sit inside sentences); a list line starts with a capital
/** With nothing to list, the «stays on the phone» line is true only for an innocent op of a rolled-back group. A real conflict (40001, not «group rolled back») on a table or field the list does not cover has had its row replaced by the server's: the refusal text already says what to do. */
export const showsKept = (code: string | undefined, reason: string | undefined): boolean => code !== CONFLICT_CODE || /^group rolled back/i.test(reason ?? '');

/** The fields of `typed` (the refused op's row) that differ from `now` (the row the phone shows), as label and the two values in the farmer's words. */
export function changedFields(table: string, typed: unknown, now: unknown): TypedField[] {
  const specs = FIELDS[table];
  if (specs === undefined || typeof typed !== 'object' || typed === null || Array.isArray(typed)) return [];
  const cur = typeof now === 'object' && now !== null ? (now as Record<string, unknown>) : {};
  const out: TypedField[] = [];
  for (const [col, v] of Object.entries(typed as Record<string, unknown>)) {
    const spec = specs[col];
    if (spec === undefined || raw(v) === raw(cur[col])) continue;
    out.push({ label: cap(t(spec.label)), typed: show(spec.fmt, v), now: show(spec.fmt, cur[col]) });
  }
  return out;
}
