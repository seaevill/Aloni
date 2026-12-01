import { t } from '../i18n';
import { validBoundary, type Boundary } from '../map/geo';
import type { PlantingMark } from '../plantings/marks';
import './parcel-sketch.css';

interface Shape {
  points: string;
  kind: 'boundary' | 'rect' | 'poly';
  rotation: number;
}

function outline(boundary: Boundary): Shape | undefined {
  const ring = boundary.coordinates[0];
  const xs = ring.map(([x]) => x);
  const ys = ring.map(([, y]) => y);
  const minX = Math.min(...xs);
  const minY = Math.min(...ys);
  const width = Math.max(...xs) - minX;
  const height = Math.max(...ys) - minY;
  if (width <= 0 || height <= 0) return;
  const scale = Math.min(280 / width, 150 / height);
  const points = ring.map(([x, y]) => `${170 + (x - minX - width / 2) * scale},${100 - (y - minY - height / 2) * scale}`).join(' ');
  return { points, kind: 'boundary', rotation: 0 };
}

function sampleOutline(sketch: unknown): Shape | undefined {
  if (typeof sketch !== 'object' || sketch === null) return;
  const { shape, rotation_deg: rotation } = sketch as Record<string, unknown>;
  if ((shape !== 'rect' && shape !== 'poly') || typeof rotation !== 'number' || !Number.isFinite(rotation)) return;
  const points = shape === 'poly' ? '70,50 250,35 285,125 210,165 60,150' : '60,45 280,45 280,160 60,160';
  return { points, kind: shape, rotation };
}

/** Recorded geometry takes precedence. Prototype sketches are illustrative and only rendered in Demo. */
export function ParcelSketch({ boundary, sample, decorative = false, marks = [], highlight, clipKey = 'sk', labels, band = false }: { boundary: unknown; sample?: unknown; decorative?: boolean; marks?: readonly PlantingMark[]; highlight?: string; clipKey?: string; labels?: Readonly<Record<string, string>>; band?: boolean }) {
  const shape = validBoundary(boundary) ? outline(boundary) : sampleOutline(sample);
  if (!shape) return <span class="muted" data-testid="parcel-nosketch">{t('detail.nosketch')}</span>;
  return <svg class="sketch parcel-sketch" viewBox={band ? '0 20 340 160' : '0 0 340 200'} role={decorative ? undefined : 'img'}
    aria-hidden={decorative ? 'true' : undefined} aria-label={decorative ? undefined : t('detail.sketch')}
    data-testid="parcel-sketch" data-shape={shape.kind}>
    <polygon points={shape.points} transform={`rotate(${shape.rotation} 170 100)`} />
    {marks.length > 0 && <SketchMarks points={shape.points} rotation={shape.rotation} marks={marks} highlight={highlight} clipKey={clipKey} />}
    {marks.length > 0 && labels && <SketchLabels points={shape.points} rotation={shape.rotation} marks={marks} labels={labels} />}
  </svg>;
}

/** The plantings as strips inside the parcel outline (clipped to it). Illustrative: the caption under the sketch says so. */
function SketchMarks({ points, rotation, marks, highlight, clipKey }: { points: string; rotation: number; marks: readonly PlantingMark[]; highlight?: string; clipKey: string }) {
  const xy = points.split(' ').map((p) => p.split(",").map((n) => Number.parseFloat(n)));
  const xs = xy.map(([x]) => x as number); const ys = xy.map(([, y]) => y as number);
  const x0 = Math.min(...xs); const y0 = Math.min(...ys); const w = Math.max(...xs) - x0; const h = Math.max(...ys) - y0;
  const rotate = `rotate(${rotation} 170 100)`;
  return <g transform={rotate}>
    <clipPath id={`clip-${clipKey}`}><polygon points={points} /></clipPath>
    <g clip-path={`url(#clip-${clipKey})`}>
      {marks.map((m) => <rect key={m.id} class={m.id === highlight ? 'sketch-mark on' : 'sketch-mark'} data-testid="sketch-mark" data-id={m.id} x={x0 + m.from * w} y={y0} width={(m.to - m.from) * w} height={h} />)}
    </g>
  </g>;
}

const CHAR_W = 8.5;   // an estimate of one bold 14 px Greek letter in the 340-wide drawing
const bounds = (points: string) => {
  const xy = points.split(' ').map((p) => p.split(',').map((n) => Number.parseFloat(n)));
  const xs = xy.map(([x]) => x as number); const ys = xy.map(([, y]) => y as number);
  const x0 = Math.min(...xs); const y0 = Math.min(...ys);
  return { x0, y0, w: Math.max(...xs) - x0, h: Math.max(...ys) - y0 };
};
const fits = (m: PlantingMark, name: string, w: number): boolean => name.length * CHAR_W + 24 <= (m.to - m.from) * w;   // the name at its normal width inside its strip

/** The ids whose crop name does NOT fit its strip at normal glyph width: no pill is drawn for them (never squeezed); the page lists them in a legend under the drawing. */
export function unlabelled(boundary: unknown, sample: unknown, marks: readonly PlantingMark[], labels: Readonly<Record<string, string>>): string[] {
  const shape = validBoundary(boundary) ? outline(boundary) : sampleOutline(sample);
  if (!shape) return marks.map((m) => m.id);
  const { w } = bounds(shape.points);
  return marks.filter((m) => !fits(m, labels[m.id] ?? '', w)).map((m) => m.id);
}

/** dv-38b: each planting's crop NAME in a pill on its strip (the mockup's parcel page), placed at the strip's centre and turned with the outline. A name too wide for its strip gets no pill (see `unlabelled`). */
function SketchLabels({ points, rotation, marks, labels }: { points: string; rotation: number; marks: readonly PlantingMark[]; labels: Readonly<Record<string, string>> }) {
  const { x0, y0, w, h } = bounds(points);
  const rad = (rotation * Math.PI) / 180;
  return <g>{marks.map((m) => {
    const name = labels[m.id];
    if (name === undefined || name === '' || !fits(m, name, w)) return null;
    const dx = x0 + ((m.from + m.to) / 2) * w - 170; const dy = y0 + h / 2 - 100;
    const cx = 170 + dx * Math.cos(rad) - dy * Math.sin(rad); const cy = 100 + dx * Math.sin(rad) + dy * Math.cos(rad);
    const text = name.length * CHAR_W;
    return <g key={m.id}>
      <rect class="sketch-pill" x={cx - text / 2 - 10} y={cy - 13} width={text + 20} height={26} rx={13} />
      <text class="sketch-label" data-testid="sketch-label" x={cx} y={cy} text-anchor="middle" dominant-baseline="central">{name}</text>
    </g>;
  })}</g>;
}
