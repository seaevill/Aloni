import { useEffect, useRef, useState } from 'preact/hooks';
import { db } from '../db';
import { putLocal } from '../repo';

// «Υπολογισμός ψεκαστικού»: the tank volume and the water rate (l per στρέμμα) the grower typed, kept on this phone per farm. Information only; no label data lives here.
// hata-113: the values are written ONLY when the grower changes one, and only under the farm they were read for (`farm` in the state). Nothing is written when the sheet opens or closes. The sheet draws nothing until
// `ready` (THIS farm's read has finished), so nothing can be typed before it; a change before that is a no-op. The frame after a farm switch is not ready and shows empty values (never the farm just left); a read
// that returns after a switch or a close is dropped. A failed read opens the fields empty and writes nothing.
export const sprayCalcKey = (farm: string): string => `spray_calc:${farm}`;
interface Vals { tank: string; water: string }
interface Loaded extends Vals { farm: string; ready: boolean }

export function useSprayCalcDefaults(farm: string) {
  const [s, setS] = useState<Loaded>({ farm, tank: '', water: '', ready: false });
  const cur: Loaded = s.farm === farm ? s : { farm, tank: '', water: '', ready: false };
  const latest = useRef(cur); latest.current = cur;                    // read by `change`, so two changes in one tick both count
  useEffect(() => {
    let live = true;
    void (async () => {
      let v: Partial<Vals> | undefined;
      try { v = (await db.settings.get(sprayCalcKey(farm)))?.value as Partial<Vals> | undefined; } catch { v = undefined; }
      if (live) setS({ farm, tank: v?.tank ?? '', water: v?.water ?? '', ready: true });
    })();
    return () => { live = false; };
  }, [farm]);
  const change = (patch: Partial<Vals>): void => {
    const c = latest.current;
    if (!c.ready || c.farm !== farm) return;
    const next: Loaded = { ...c, ...patch };
    latest.current = next; setS(next);
    void putLocal(db, sprayCalcKey(farm), { tank: next.tank, water: next.water });
  };
  return { tank: cur.tank, water: cur.water, ready: cur.ready, setTank: (v: string) => change({ tank: v }), setWater: (v: string) => change({ water: v }) };
}
