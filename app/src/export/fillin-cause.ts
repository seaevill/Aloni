import type { RegisterData } from './register';
import { fillInRecords } from './fillin';

/** One cause that many records share: a product with no registration number, or a field with no ΟΣΔΕ code. `sprayIds` = the register records (in force) that wait for that one value. */
export interface CauseGroup { id: string; sprayIds: string[] }
export interface CauseGroups { auth: CauseGroup[]; iacs: CauseGroup[] }

/** The same gaps as `fillInRecords`, grouped by what has to be typed: one product number closes every record of that product, one field code every record on that field. Reads only: nothing is filled in, defaulted or hidden, and the per-record list stays as it is. */
export function fillInByCause(d: RegisterData): CauseGroups {
  const auth = new Map<string, Set<string>>();
  const iacs = new Map<string, Set<string>>();
  const add = (m: Map<string, Set<string>>, key: string | undefined, sprayId: string) => { if (!key) return; const s = m.get(key) ?? new Set<string>(); s.add(sprayId); m.set(key, s); };
  for (const r of fillInRecords(d)) {
    for (const i of r.items) {
      if (i.code === 'missing_authorisation_number') add(auth, i.productId, r.sprayId);
      else if (i.code === 'missing_iacs_parcel_id') add(iacs, i.parcelId, r.sprayId);
    }
  }
  const out = (m: Map<string, Set<string>>): CauseGroup[] => [...m].map(([id, s]) => ({ id, sprayIds: [...s] }));
  return { auth: out(auth), iacs: out(iacs) };
}
