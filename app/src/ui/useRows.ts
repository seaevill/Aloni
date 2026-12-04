import { useEffect, useRef, useState } from 'preact/hooks';
import { activeFarm, dataVersion, db } from '../db';
import type { FarmTable, Row } from '../db/schema';

export interface Rows { rows: Row[] | null; failed: boolean }

/** hata-110: every screen part that reads the phone's database and re-reads when `dataVersion` moves says here which version it has finished reading, so a save can wait until the screen it returns to is up to date (see `dataSettled`). */
interface Reader { ver: number }
const readers = new Set<Reader>();
export function useReader(): Reader {
  const ref = useRef<Reader>({ ver: -1 });
  useEffect(() => { const r = ref.current; readers.add(r); return () => { readers.delete(r); }; }, []);
  return ref.current;
}

const SETTLE_LIMIT_MS = 1500;
/**
 * hata-110: resolves once every reader on screen has read the data version of THIS moment (or after 1.5 s: a read that never ends must not keep a form open).
 * A save bumps `dataVersion` and then shows Σήμερα again; without this wait Σήμερα was drawn first from the old rows («no cut written» right after a cut was written) and grew in stages as each table came back, pushing the rows under the finger down.
 */
export async function dataSettled(): Promise<void> {
  const want = dataVersion.value; const end = Date.now() + SETTLE_LIMIT_MS;
  await new Promise((r) => setTimeout(r, 0));
  while (Date.now() < end && [...readers].some((r) => r.ver < want)) await new Promise((r) => setTimeout(r, 10));
}

/**
 * hata-146: false until every reader on screen has read the data of this moment (`dataSettled`, 1.5 s at most), then true for the life of the component. A screen that draws its buttons before its data is in pushes them down as each block arrives
 * (Παραγγελίες: Πελάτες 227 → 2808 px in ~110 ms); the screen keeps its body see-through and `inert` (it keeps its place but cannot be pressed) until this says true, so what can be pressed has already reached its place.
 */
export function useSettled(): boolean {
  const [done, setDone] = useState(false);
  useEffect(() => { let live = true; void dataSettled().then(() => { if (live) setDone(true); }); return () => { live = false; }; }, []);
  return done;
}

export function useRows(table: FarmTable): Rows {
  const [state, setState] = useState<Rows>({ rows: null, failed: false });
  const reader = useReader();
  const farm = activeFarm.value;
  const ver = dataVersion.value;
  useEffect(() => {
    let live = true;
    void db[table].where('farm_id').equals(farm).toArray()
      .then((rows) => { reader.ver = Math.max(reader.ver, ver); return live && setState({ rows, failed: false }); })
      .catch(() => { reader.ver = Math.max(reader.ver, ver); return live && setState({ rows: null, failed: true }); });
    return () => { live = false; };
  }, [table, farm, ver]);
  return state;
}

/** hata-129: true when ANY of these reads failed. A table the phone could not read is not an empty table: whoever draws a waiting-period result from it must say «unknown». */
export const anyFailed = (...qs: readonly Rows[]): boolean => qs.some((q) => q.failed);
