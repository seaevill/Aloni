// The Demo farm's hourly weather: FICTIONAL, six fixed times of day, shown only on the Demo farm and labelled as demo data. The real farm never reads this file: the server stores daily weather only (step b of ar-21 will add hours).
// A field a row does not have is left out (undefined) and the screen writes «—»: never 0, never a made-up fill-in.
export interface DemoHour {
  h: number;
  /** the day's lowest-to-highest temperature spread, in tenths of the range (0 = the lowest, 10 = the highest) */
  tenth: number;
  /** km/h */ wind?: number;
  /** degrees the wind blows FROM, 0 = north */ dir?: number;
  /** km/h */ gust?: number;
  /** % */ rh?: number;
  /** chance of rain, % */ pop?: number;
  /** mm in that hour */ mm?: number;
}

export const DEMO_HOURS: readonly DemoHour[] = [
  { h: 6, tenth: 0, wind: 8, dir: 45, gust: 14, rh: 82, pop: 10, mm: 0 },
  { h: 9, tenth: 3, wind: 12, dir: 90, gust: 20, rh: 70, pop: 10, mm: 0 },
  { h: 12, tenth: 8, wind: 18, dir: 135, gust: 28, rh: 55, pop: 20, mm: 0 },
  { h: 15, tenth: 10, wind: 22, dir: 180, gust: 34, rh: 48, pop: 30, mm: 0.2 },
  { h: 18, tenth: 6, wind: 14, dir: 225, gust: 22, rh: 60, pop: 40, mm: 0.4 },
  { h: 21, tenth: 2, wind: 9, dir: 270, rh: 78 },
];

export type Compass = 'n' | 'ne' | 'e' | 'se' | 's' | 'sw' | 'w' | 'nw';
const POINTS: readonly Compass[] = ['n', 'ne', 'e', 'se', 's', 'sw', 'w', 'nw'];
const EDGES: readonly number[] = [22.5, 67.5, 112.5, 157.5, 202.5, 247.5, 292.5, 337.5];   // the upper edge of each point; from 337,5° on it is north again

/** The compass point (eight of them) of a wind direction in degrees. */
export function compass(deg: number): Compass {
  const d = ((deg % 360) + 360) % 360;
  const at = EDGES.findIndex((e) => d < e);
  return at < 0 ? 'n' : POINTS[at]!;
}
