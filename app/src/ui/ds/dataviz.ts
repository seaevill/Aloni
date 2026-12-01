// Pure geometry and arithmetic of the data-viz components. A missing value (null) is a GAP: it is never drawn as 0 and never added to a total.
export interface Bar { x: number; y: number; w: number; h: number }
const GAP = 4;       // between two bars
const STUB = 2;      // a LOGGED zero keeps a visible 2 px stub; a missing value (null) has no bar at all

/** The bars of a stat tile in a w×h box, one slot per value. A missing value is `undefined` (no bar, never a zero-height one); the tallest known value fills the box. */
export function barSlots(values: ReadonlyArray<number | null>, w: number, h: number): Array<Bar | undefined> {
  const known = values.filter((v): v is number => v !== null && Number.isFinite(v));
  const hi = known.reduce((a, b) => (b > a ? b : a), 0);
  const bw = (w - GAP * Math.max(values.length - 1, 0)) / Math.max(values.length, 1);
  return values.map((v, i) => {
    if (v === null || !Number.isFinite(v)) return undefined;
    const bh = hi === 0 ? STUB : Math.max(STUB, (v / hi) * h);
    return { x: i * (bw + GAP), y: h - bh, w: bw, h: bh };
  });
}

export interface Week { orders: number | null; eligible: number | null; unknown: number | null }
/** Short / extra / even, only when BOTH numbers are known. Held and unknown supply never count as eligible. */
export function weekDelta(orders: number | null, eligible: number | null): { kind: 'short' | 'extra' | 'even'; n: number } | undefined {
  if (orders === null || eligible === null) return undefined;
  if (orders > eligible) return { kind: 'short', n: orders - eligible };
  if (orders < eligible) return { kind: 'extra', n: eligible - orders };
  return { kind: 'even', n: eligible - orders };
}
/** The largest KNOWN number across the weeks (the bars' scale); undefined when nothing is known. */
export function weekScale(weeks: readonly Week[]): number | undefined {
  const all = weeks.flatMap((w) => [w.orders, w.eligible, w.unknown]).filter((v): v is number => v !== null && Number.isFinite(v));
  return all.length === 0 ? undefined : all.reduce((a, b) => (b > a ? b : a));
}
