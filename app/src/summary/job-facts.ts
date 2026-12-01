import { phiEnd } from '@aloni/rules-core';
import type { Row, WeatherRow } from '../db/schema';
import type { I18nKey } from '../i18n';
import { readUse, statusOf } from '../labels/label-use';
import { dayOf, parseDays, type Day } from '../weather/strip';

// ar-20, «Εργασίες → one job»: the facts a detail sheet shows next to the record. FACTS ONLY. Nothing here judges a delay, a soil or a spraying day (CLAUDE.md safety rules 1-3):
// a value that is not stored, not signed or not readable is `undefined` = unknown, never a default and never a neighbouring day.

const SKIP_KEYS: Readonly<Record<string, I18nKey>> = { rain: 'worker.skip.rain', wind: 'worker.skip.wind', no_product: 'worker.skip.no_product', other: 'worker.skip.other' };
/** The text key of the reason the worker recorded with «Δεν έγινε»; undefined for anything that is not one of the four known reasons («no reason written»). */
export const skipLabelKey = (reason: string | undefined): I18nKey | undefined => (reason !== undefined && Object.hasOwn(SKIP_KEYS, reason) ? SKIP_KEYS[reason] : undefined);

/**
 * «If sprayed at `at`, the earliest cut»: the spraying time + the waiting period (PHI) of the SIGNED label of this product on EVERY crop of the job (the latest end counts).
 * No product, no crop, no label for a crop, a label that is not signed exactly as it stands, or a PHI that is missing / «not on the label» = undefined (unknown, blocked). Same rule as `harvestGate`.
 */
export function earliestCutIfSprayedAt(productId: string | undefined, cropIds: readonly string[], labels: readonly Row[], at: string): string | undefined {
  if (productId === undefined || cropIds.length === 0) return undefined;
  let latest: string | undefined;
  for (const crop of new Set(cropIds)) {
    const mine = labels.filter((l) => l.product_id === productId && l.crop_id === crop && !l.deleted_at);
    if (mine.length === 0) return undefined;
    for (const l of mine) {
      if (statusOf(l) !== 'signed') return undefined;       // an unsigned draft is unknown even with values
      const end = phiEnd(at, readUse(l).phiDays);
      if (!end.known) return undefined;
      if (latest === undefined || end.value > latest) latest = end.value;   // ISO seconds sort like time
    }
  }
  return latest;
}

export interface ParcelDays { parcelId: string; planned: Day | undefined; today: Day | undefined }
/** The STORED weather of the job's planned day and of today, per distinct parcel. A day that is not stored is undefined: no other day, parcel or forecast stands in. */
export function jobWeather(parcelIds: readonly string[], plannedFor: string | undefined, today: string, rows: readonly WeatherRow[]): ParcelDays[] {
  return [...new Set(parcelIds)].map((parcelId) => {
    const days = parseDays(rows.find((w) => w.parcel_id === parcelId)?.days);
    return { parcelId, planned: plannedFor === undefined ? undefined : dayOf(days, plannedFor), today: dayOf(days, today) };
  });
}
