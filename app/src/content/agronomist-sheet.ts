import { statusOf } from '../labels/label-use';
import { effectiveSprays } from '../spray/spray';
import type { Row } from '../db/schema';

// «Φύλλο για τον γεωπόνο» (tp-13; title approved by Bora 2026-11-30): a printable sheet with EVERY [SET] threshold of docs/plan/RULES.md as an EMPTY box, for the agronomist to fill in by hand.
// Nothing here carries a number: no placeholder from RULES.md («v2 used 2», «commonly 25–30 °C»), no default, no suggestion. The agronomist decides; Bora records it later through the normal screens.
// Greek rule 5: no Greek term is invented. A section is titled with the existing rule name (el.json `rule.*`); a box is named by its rule id and parameter id (e.g. «FROST · t_min»), which the
// agronomist reads against RULES.md. `rule` is the heading id in RULES.md (tests/unit/agronomist-sheet.test.ts checks the coverage against that file).
export interface SheetItem { param: string; unit?: string }
export interface SheetSection { rule: string; titleKey: string; items: readonly SheetItem[] }

const s = (rule: string, titleKey: string, items: ReadonlyArray<readonly [string, string?]>): SheetSection => ({ rule, titleKey, items: items.map(([param, unit]) => ({ param, ...(unit ? { unit } : {}) })) });

export const SHEET_SECTIONS: readonly SheetSection[] = [
  s('WEATHER', 'rule.lwd', [['rh_wet_min', '%'], ['dewpoint_gap_max', '°C'], ['dry_tail', 'ώρ.']]),
  s('SPRAY-WIN', 'rule.spray_win', [['rh_wet_min', '%'], ['wind_max', 'km/h'], ['gust_max', 'km/h'], ['inversion_after_sunrise', 'ώρ.'], ['leaves_dry_min', 'ώρ.'], ['rainfast_default', 'ώρ.'], ['rain_next_day_max', 'mm'], ['temp_max', '°C']]),
  s('PHI', 'rule.phi', [['drift_buffer']]),
  s('PHI-GUARD', 'rule.phi_guard', [['buffer_days', 'ημέρες']]),
  s('REI', 'rule.rei', [['dry_wait_default', 'ώρ.']]),
  s('ROT', 'rule.rot', [['season_definition'], ['max_consecutive_per_group'], ['max_share_per_group', '%']]),
  s('STOCK', 'rule.stock', [['low_factor', '×'], ['expiring_days', 'ημέρες'], ['count_every', 'εβδ.']]),
  s('FROST', 'rule.frost', [['cloud_max', 'okta'], ['wind_max', 'km/h'], ['t_min', '°C'], ['offset_plain', '°C'], ['offset_slope', '°C'], ['offset_coast', '°C'], ['damage_temp', '°C'], ['damage_duration', 'ώρ.']]),
  s('DM-SPIN', 'rule.dm_spin', [['wet_hours_min', 'ώρ.'], ['temp_band', '°C'], ['nights_window'], ['scoring']]),
  s('LWD', 'rule.lwd', [['temp_band', '°C'], ['wet_hours_warn', 'ώρ.']]),
  s('N', 'rule.n', [['incorporate_mm', 'mm'], ['incorporate_days', 'ημέρες'], ['leach_rain_mm', 'mm'], ['pre_harvest_days', 'ημέρες'], ['dose_per_crop', 'kg/στρ.'], ['soil_test_max_age', 'μήνες']]),
  s('IRR', 'rule.irr', [['depletion_trigger', '%'], ['kc_herbs']]),
  s('SALT', 'rule.salt', [['ece_parsley', 'dS/m'], ['ece_rocket', 'dS/m'], ['ece_herbs', 'dS/m'], ['retest_months', 'μήνες']]),
  s('SOW', 'rule.sow', [['family_years', 'έτη'], ['disease_years', 'έτη'], ['rain_max', 'mm'], ['rain_days', 'ημέρες'], ['germ_rocket', '°C'], ['germ_coriander', '°C'], ['germ_dill', '°C']]),
  s('HARV-FC', 'rule.harv_fc', [['winter_factor'], ['tb_rocket', '°C'], ['tb_parsley', '°C'], ['tb_coriander', '°C'], ['tb_dill', '°C'], ['gdd_to_harvest', '°C·ημέρες'], ['yield_per_str', 'kg/στρ.'], ['crate_kg', 'kg'], ['waste', '%']]),
  s('GAP', 'rule.gap', [['gap_pct', '%'], ['gap_crates', 'κλούβες'], ['horizon_weeks', 'εβδ.']]),
];

export interface Pair { productId: string; cropId: string }
export interface PairInput { sprays: readonly Row[]; links: readonly Row[]; plantings: readonly Row[]; labels: readonly Row[] }

/**
 * The product × crop pairs the farm has used (a spray record on a planting of that crop) or has entered a label for, that have NO signed, complete and unchanged label use.
 * Each one gets an empty row on the sheet. A pair with a signed label is left out; nothing is ever filled in from what the farm entered.
 */
export function pairsWithoutSignedLabel(input: PairInput): Pair[] {
  const seen = new Map<string, Pair>();
  const add = (productId: unknown, cropId: unknown) => { if (typeof productId === 'string' && typeof cropId === 'string') seen.set(JSON.stringify([productId, cropId]), { productId, cropId }); };
  const labels = input.labels.filter((l) => !l.deleted_at);
  for (const sp of effectiveSprays(input.sprays.filter((r) => !r.deleted_at))) {
    for (const link of input.links) if (link.job_id === sp.job_id) add(sp.product_id, input.plantings.find((p) => p.id === link.planting_id)?.crop_id);
  }
  for (const l of labels) add(l.product_id, l.crop_id);
  return [...seen.values()].filter((p) => !labels.some((l) => l.product_id === p.productId && l.crop_id === p.cropId && statusOf(l) === 'signed'));
}
