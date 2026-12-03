import { useEffect, useState } from 'preact/hooks';
import { db } from '../db';
import { putLocal } from '../repo';

// «Υπολογισμός ψεκαστικού»: the tank volume and the water rate (l per στρέμμα) the grower typed, kept on this phone per farm. Information only; no label data lives here.
// hata-113: the values are written ONLY when the grower changes one, and only under the farm they were read for (`s.farm`). Nothing is written when the sheet opens or closes, and the frame after a farm switch
// shows empty fields (never the farm just left) until THIS farm's read has finished. A read that returns after a switch or a close is dropped.
export const sprayCalcKey = (farm: string): string => `spray_calc:${farm}`;
interface Vals { tank: string; water: string }
interface Loaded extends Vals { farm: string; ready: boolean; typed: Partial<Vals> }

export function useSprayCalcDefaults(farm: string) {
  const [s, setS] = useState<Loaded>({ farm, tank: '', water: '', ready: false, typed: {} });
  const cur: Loaded = s.farm === farm ? s : { farm, tank: '', water: '', ready: false, typed: {} };
  useEffect(() => {
    let live = true;
    void (async () => {
      const v = (await db.settings.get(sprayCalcKey(farm)))?.value as Partial<Vals> | undefined;
      if (!live) return;
      const typed = cur.typed;                                         // typed before the read returned: kept on top of what was saved
      const next = { tank: typed.tank ?? v?.tank ?? '', water: typed.water ?? v?.water ?? '' };
      setS({ farm, ...next, ready: true, typed: {} });
      if (Object.keys(typed).length > 0) void putLocal(db, sprayCalcKey(farm), next);
    })();
    return () => { live = false; };
  }, [farm]);
  const change = (patch: Partial<Vals>): void => {
    if (!cur.ready) { setS({ ...cur, typed: { ...cur.typed, ...patch } }); return; }
    const next = { tank: patch.tank ?? cur.tank, water: patch.water ?? cur.water };
    setS({ farm, ...next, ready: true, typed: {} });
    void putLocal(db, sprayCalcKey(farm), next);
  };
  const shown = (k: keyof Vals): string => cur.typed[k] ?? cur[k];
  return { tank: shown('tank'), water: shown('water'), setTank: (v: string) => change({ tank: v }), setWater: (v: string) => change({ water: v }) };
}
