import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

// hata-112 (safety rule 4): Σήμερα keeps ONE LoadsLine mounted while the farm changes (Demo <-> the real farm, loading or removing the Demo). `useState(initial)` only reads its initial value on the first mount, so the hook handed the
// PREVIOUS farm's loads to the new farm for a frame. These tests render one mounted component through a farm switch and look at the value of EVERY render, not only the settled one. The hooks are a small stand-in with preact's ordering:
// state is kept per slot, an effect runs after the render when its deps changed, and `settle()` lets the async reads finish.
interface Fx { deps?: unknown[]; run: () => void | (() => void); cleanup?: void | (() => void) }
interface Host { slots: unknown[]; fx: Fx[]; i: number; j: number; pending: Fx[] }
const h = vi.hoisted(() => {
  const state = { cur: undefined as Host | undefined };
  return { state };
});
vi.mock('preact/hooks', () => ({
  useRef: <T,>(v: T) => { const host = h.state.cur!; const k = host.i; host.i += 1; return (host.slots[k] ??= { current: v }) as { current: T }; },
  useState: <T,>(init: T) => {
    const host = h.state.cur!; const k = host.i; host.i += 1;
    if (!(k in host.slots)) host.slots[k] = init;
    return [host.slots[k] as T, (v: T) => { host.slots[k] = v; }] as const;
  },
  useEffect: (run: () => void | (() => void), deps?: unknown[]) => {
    const host = h.state.cur!; const k = host.j; host.j += 1;
    const old = host.fx[k]; const changed = !old || !deps || !old.deps || deps.some((d, n) => !Object.is(d, (old.deps as unknown[])[n]));
    const e: Fx = old ?? { run }; e.run = run; e.deps = deps; host.fx[k] = e;
    if (changed) host.pending.push(e);
  },
}));
vi.mock('../../src/db', async () => { const { signal } = await import('@preact/signals'); return { activeFarm: signal('farm-a'), dataVersion: signal(1), db: {} }; });
vi.mock('../../src/ui/useRows', () => ({ useReader: () => ({ ver: -1 }) }));
const farmOrders = vi.hoisted(() => ({ read: vi.fn() }));
vi.mock('../../src/orders/store', () => ({ loadOrders: async (_db: unknown, farm: string) => farmOrders.read(farm) }));
vi.mock('../../src/stock/destination', () => ({ loadDestinations: async () => ({}) }));
vi.mock('../../src/stock/store-out', () => ({ loadOuts: async () => ({}), outBySlug: () => ({}) }));

// q-3d: the first import of the board loads and transforms its whole module graph (~2 s alone, past the 5 s of a test under load). It is done once here, so no test is timed for it; every test still gets a fresh module (resetModules).
beforeAll(async () => { await import('../../src/ui/LoadsBoard'); }, 60_000);

const orders = (farm: string) => ({ orders: { days: { '2026-12-03': { [farm]: 7 } } }, map: { marker: farm } });
type Seen = Array<{ farm: string; marker: string | undefined }>;

beforeEach(() => { vi.resetModules(); farmOrders.read.mockReset(); farmOrders.read.mockImplementation(async (farm: string) => orders(farm)); });

async function mounted() {
  const { activeFarm, dataVersion } = await import('../../src/db');
  activeFarm.value = 'farm-a'; dataVersion.value = 1;   // the mocked signals live across resetModules
  const { useLoadsData } = await import('../../src/ui/LoadsBoard');
  const host: Host = { slots: [], fx: [], i: 0, j: 0, pending: [] };
  const seen: Seen = [];
  const render = (): void => {
    h.state.cur = host; host.i = 0; host.j = 0;
    const d = useLoadsData(); h.state.cur = undefined;
    seen.push({ farm: activeFarm.value, marker: (d?.map as { marker?: string } | undefined)?.marker });
    for (const e of host.pending.splice(0)) { if (typeof e.cleanup === 'function') e.cleanup(); e.cleanup = e.run(); }
  };
  const settle = async (): Promise<void> => { for (let n = 0; n < 6; n += 1) await Promise.resolve(); await new Promise((r) => setTimeout(r, 0)); };
  return { activeFarm, dataVersion, render, settle, seen };
}

describe('hata-112: a farm switch never shows the previous farm\'s loads', () => {
  it('the first render after the switch (Demo -> real farm) draws nothing, then the new farm\'s own loads', async () => {
    const m = await mounted();
    m.render(); await m.settle(); m.render();
    expect(m.seen.at(-1)).toEqual({ farm: 'farm-a', marker: 'farm-a' });
    m.activeFarm.value = 'farm-b';
    m.render();                                                      // the frame right after the switch
    expect(m.seen.at(-1)).toEqual({ farm: 'farm-b', marker: undefined });
    await m.settle(); m.render();
    expect(m.seen.at(-1)).toEqual({ farm: 'farm-b', marker: 'farm-b' });
    for (const s of m.seen) expect(s.marker === undefined || s.marker === s.farm, `a frame of ${s.farm} drew ${s.marker}`).toBe(true);
  });

  it('switching back to the farm read before never shows the farm just left (the cache holds one farm, so it is empty until the re-read), then its own loads', async () => {
    const m = await mounted();
    m.render(); await m.settle(); m.render();
    m.activeFarm.value = 'farm-b'; m.render(); await m.settle(); m.render();
    m.activeFarm.value = 'farm-a'; m.render();
    expect(m.seen.at(-1)?.marker).not.toBe('farm-b');
    await m.settle(); m.render();
    expect(m.seen.at(-1)).toEqual({ farm: 'farm-a', marker: 'farm-a' });
    for (const s of m.seen) expect(s.marker === undefined || s.marker === s.farm, `a frame of ${s.farm} drew ${s.marker}`).toBe(true);
  });

  it('a read of the old farm that finishes AFTER the switch is never drawn for the new farm', async () => {
    const m = await mounted();
    let release: (() => void) | undefined;
    farmOrders.read.mockImplementation(async (farm: string) => { if (farm === 'farm-a') await new Promise<void>((r) => { release = r; }); return orders(farm); });
    m.render();                                                      // farm-a read starts and hangs
    m.activeFarm.value = 'farm-b'; m.render(); await m.settle(); m.render();
    release?.(); await m.settle(); m.render();
    expect(m.seen.at(-1)).toEqual({ farm: 'farm-b', marker: 'farm-b' });
    for (const s of m.seen) expect(s.marker === undefined || s.marker === s.farm, `a frame of ${s.farm} drew ${s.marker}`).toBe(true);
  });

  it('hata-110 stays: after a save on the SAME farm the very first render already has the loads', async () => {
    const m = await mounted();
    m.render(); await m.settle(); m.render();
    m.dataVersion.value = 2; m.render();                             // the save bumps the data version: the old figures stay in place while the re-read runs
    expect(m.seen.at(-1)).toEqual({ farm: 'farm-a', marker: 'farm-a' });
    await m.settle(); m.render();
    expect(m.seen.at(-1)).toEqual({ farm: 'farm-a', marker: 'farm-a' });
  });
});
