import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { AppDB } from '../../src/db/schema';
import { newDb } from '../helpers/factories';

// hata-113 (safety rule 4): the sheet «Υπολογισμός ψεκαστικού» kept the grower's tank and water rate with an effect on [farm, tank, water], which also ran on the first render (tank='' water='') and after a farm switch
// (the OLD farm's values under the NEW farm's key). Both lose or leak a farm's data. The hooks below are a small stand-in with preact's ordering: state per slot, an effect after the render when its deps changed,
// cleanup on a dep change and on unmount; `settle()` lets the async IndexedDB work finish.
interface Fx { deps?: unknown[]; run: () => void | (() => void); cleanup?: void | (() => void) }
interface Host { slots: unknown[]; fx: Fx[]; i: number; j: number; pending: Fx[] }
const h = vi.hoisted(() => ({ cur: undefined as unknown, dbs: [] as unknown[] }));
vi.mock('preact/hooks', () => ({
  useRef: <T,>(v: T) => { const host = h.cur as Host; const k = host.i; host.i += 1; return (host.slots[k] ??= { current: v }) as { current: T }; },
  useState: <T,>(init: T) => {
    const host = h.cur as Host; const k = host.i; host.i += 1;
    if (!(k in host.slots)) host.slots[k] = init;
    return [host.slots[k] as T, (v: T) => { host.slots[k] = v; }] as const;
  },
  useEffect: (run: () => void | (() => void), deps?: unknown[]) => {
    const host = h.cur as Host; const k = host.j; host.j += 1;
    const old = host.fx[k]; const changed = !old || !deps || !old.deps || deps.some((d, n) => !Object.is(d, (old.deps as unknown[])[n]));
    const e: Fx = old ?? { run }; e.run = run; e.deps = deps; host.fx[k] = e;
    if (changed) host.pending.push(e);
  },
}));
vi.mock('../../src/db', () => ({ get db() { return h.dbs[0]; } }));

const A = 'farm-a'; const B = 'farm-b';
const key = (f: string) => `spray_calc:${f}`;
let db: AppDB;
beforeEach(async () => { db = await newDb(); h.dbs[0] = db; vi.resetModules(); });

async function mounted(farm: string) {
  const { useSprayCalcDefaults } = await import('../../src/ui/spray-calc-defaults');
  const host: Host = { slots: [], fx: [], i: 0, j: 0, pending: [] };
  const seen: Array<{ farm: string; tank: string; water: string }> = [];
  let current = farm; let last: ReturnType<typeof useSprayCalcDefaults> | undefined;
  const render = (): ReturnType<typeof useSprayCalcDefaults> => {
    h.cur = host; host.i = 0; host.j = 0;
    last = useSprayCalcDefaults(current); h.cur = undefined;
    seen.push({ farm: current, tank: last.tank, water: last.water });
    for (const e of host.pending.splice(0)) { if (typeof e.cleanup === 'function') e.cleanup(); e.cleanup = e.run(); }
    return last;
  };
  const settle = async (): Promise<void> => { for (let n = 0; n < 6; n += 1) await Promise.resolve(); await new Promise((r) => setTimeout(r, 20)); };
  const unmount = (): void => { for (const e of host.fx) if (typeof e.cleanup === 'function') e.cleanup(); };
  return { render, settle, unmount, seen, switchTo: (f: string) => { current = f; }, get last() { return last!; } };
}
const saved = async (f: string) => (await db.settings.get(key(f)))?.value;

describe('hata-113: the sheet keeps the grower\'s own values, per farm', () => {
  it('opening the sheet and closing it before the read returns leaves the saved values where they were', async () => {
    await db.settings.put({ key: key(A), value: { tank: '600', water: '80' } });
    const m = await mounted(A);
    m.render(); m.unmount(); await m.settle();
    expect(await saved(A)).toEqual({ tank: '600', water: '80' });
  });

  it('opening the sheet and just looking (the read finished, nothing typed) writes nothing at all', async () => {
    await db.settings.put({ key: key(A), value: { tank: '600', water: '80' } });
    const m = await mounted(A);
    m.render(); await m.settle(); m.render();
    expect(m.last).toMatchObject({ tank: '600', water: '80' });
    await db.settings.delete(key(A));                               // if the sheet wrote again, the key would come back
    await m.settle(); m.render(); await m.settle();
    expect(await saved(A)).toBeUndefined();
  });

  it('typing after the read saves the typed values under this farm', async () => {
    await db.settings.put({ key: key(A), value: { tank: '600', water: '80' } });
    const m = await mounted(A);
    m.render(); await m.settle(); m.render();
    m.last.setTank('500'); m.render(); await m.settle();
    expect(await saved(A)).toEqual({ tank: '500', water: '80' });
    expect(m.last.tank).toBe('500');
  });

  it('a farm switch while the sheet stays open: the new farm\'s saved values stay, the old farm\'s are never written under it, and no frame shows the old farm\'s values', async () => {
    await db.settings.put({ key: key(A), value: { tank: '600', water: '80' } });
    await db.settings.put({ key: key(B), value: { tank: '300', water: '40' } });
    const m = await mounted(A);
    m.render(); await m.settle(); m.render();
    m.switchTo(B); m.render();                                        // the frame right after the switch
    expect(m.seen.at(-1)).toEqual({ farm: B, tank: '', water: '' });
    await m.settle(); m.render(); await m.settle();
    expect(await saved(B)).toEqual({ tank: '300', water: '40' });
    expect(await saved(A)).toEqual({ tank: '600', water: '80' });
    expect(m.seen.at(-1)).toEqual({ farm: B, tank: '300', water: '40' });
    for (const s of m.seen) expect(s.farm === A ? true : s.tank !== '600', `a frame of ${s.farm} drew ${s.tank}`).toBe(true);
  });

  it('a read of the old farm that finishes AFTER the switch is never drawn or saved for the new farm', async () => {
    await db.settings.put({ key: key(A), value: { tank: '600', water: '80' } });
    const m = await mounted(A);
    const realGet = db.settings.get.bind(db.settings); let release: (() => void) | undefined;
    (db.settings as unknown as { get: unknown }).get = async (k: string) => { if (k === key(A)) await new Promise<void>((r) => { release = r; }); return realGet(k); };
    m.render();                                                       // farm A's read starts and hangs
    m.switchTo(B); m.render(); await m.settle(); m.render();          // B has nothing saved
    release?.(); await m.settle(); m.render(); await m.settle();
    (db.settings as unknown as { get: unknown }).get = realGet;
    expect(m.last).toMatchObject({ tank: '', water: '' });
    expect(await saved(B)).toBeUndefined();
    expect(await saved(A)).toEqual({ tank: '600', water: '80' });
  });

  it('the fields are not offered before this farm\'s read has finished (ready=false), and a change before that is a no-op that writes nothing; ready=true after the read', async () => {
    await db.settings.put({ key: key(A), value: { tank: '600', water: '80' } });
    const m = await mounted(A);
    const first = m.render();
    expect(first.ready).toBe(false);
    first.setTank('999');                                             // cannot happen on screen (the sheet draws nothing until ready); must still be harmless
    m.render(); await m.settle();
    expect(await saved(A)).toEqual({ tank: '600', water: '80' });
    const after = m.render();
    expect(after).toMatchObject({ ready: true, tank: '600', water: '80' });
    await m.settle();
    expect(await saved(A)).toEqual({ tank: '600', water: '80' });
  });

  it('after a farm switch ready is false until THAT farm\'s read is done', async () => {
    const m = await mounted(A);
    m.render(); await m.settle(); expect(m.render().ready).toBe(true);
    m.switchTo(B); expect(m.render().ready).toBe(false);
    await m.settle(); expect(m.render().ready).toBe(true);
  });

  it('two fields changed in the same tick both survive', async () => {
    await db.settings.put({ key: key(A), value: { tank: '600', water: '80' } });
    const m = await mounted(A);
    m.render(); await m.settle(); const r = m.render();
    r.setTank('500'); r.setWater('70');
    m.render(); await m.settle();
    expect(await saved(A)).toEqual({ tank: '500', water: '70' });
    expect(m.render()).toMatchObject({ tank: '500', water: '70' });
  });

  it('a failed read still opens the fields, empty, and writes nothing', async () => {
    const m = await mounted(A);
    (db.settings as unknown as { get: unknown }).get = async () => { throw new Error('idb'); };
    m.render(); await m.settle();
    expect(m.render()).toMatchObject({ ready: true, tank: '', water: '' });
    await m.settle();
    expect(await db.settings.count()).toBe(0);
  });
});
