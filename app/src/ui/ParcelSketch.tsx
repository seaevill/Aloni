import { useLayoutEffect, useRef, useState } from 'preact/hooks';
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

/** The page header shows only the rows the outline really covers (turned with it), 10 px of air above and below: a flat field no longer carries 60 px of empty grey. */
function bandBox(shape: Shape): string {
  const rad = (shape.rotation * Math.PI) / 180;
  const ys = shape.points.split(' ').map((p) => { const [x, y] = p.split(',').map((n) => Number.parseFloat(n)); return 100 + ((x as number) - 170) * Math.sin(rad) + ((y as number) - 100) * Math.cos(rad); });
  const top = Math.min(...ys) - 10; const height = Math.max(...ys) - Math.min(...ys) + 20;
  return `0 ${top} 340 ${height}`;
}

/** Recorded geometry takes precedence. Prototype sketches are illustrative and only rendered in Demo. */
export function ParcelSketch({ boundary, sample, decorative = false, marks = [], highlight, clipKey = 'sk', labels, band = false, onUnfit }: { boundary: unknown; sample?: unknown; decorative?: boolean; marks?: readonly PlantingMark[]; highlight?: string; clipKey?: string; labels?: Readonly<Record<string, string>>; band?: boolean; onUnfit?: (ids: string[]) => void }) {
  const shape = validBoundary(boundary) ? outline(boundary) : sampleOutline(sample);
  if (!shape) return <span class="muted" data-testid="parcel-nosketch">{t('detail.nosketch')}</span>;
  return <svg class="sketch parcel-sketch" viewBox={band ? bandBox(shape) : '0 0 340 200'} role={decorative ? undefined : 'img'}
    aria-hidden={decorative ? 'true' : undefined} aria-label={decorative ? undefined : t('detail.sketch')}
    data-testid="parcel-sketch" data-shape={shape.kind}>
    <polygon points={shape.points} transform={`rotate(${shape.rotation} 170 100)`} />
    {marks.length > 0 && <SketchMarks points={shape.points} rotation={shape.rotation} marks={marks} highlight={highlight} clipKey={clipKey} />}
    {marks.length > 0 && labels && <SketchLabels points={shape.points} rotation={shape.rotation} marks={marks} labels={labels} onUnfit={onUnfit} />}  </svg>;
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

// The drawing's own units: the SVG's viewBox is 340 wide and scales with the screen, so these are drawing units, not CSS pixels (a token cannot hold them). One block, named, and every shape below derives from it.
const PILL_H = 26;                  // a name pill's height
const PILL_R = PILL_H / 2;          // its corner radius: the pill ends are half circles
const PILL_INSET = 10;              // room left and right of the name INSIDE the drawn pill
const PILL_PAD = 24;                // room a name needs to count as «fits» (a little more than the drawn inset, so the pill never touches the strip's edge)
const MARKER_R = 14;                // the numbered circle's radius (a touch over the pill's half height, so one digit sits comfortably)
const bounds = (points: string) => {
  const xy = points.split(' ').map((p) => p.split(',').map((n) => Number.parseFloat(n)));
  const xs = xy.map(([x]) => x as number); const ys = xy.map(([, y]) => y as number);
  const x0 = Math.min(...xs); const y0 = Math.min(...ys);
  return { x0, y0, w: Math.max(...xs) - x0, h: Math.max(...ys) - y0 };
};

/**
 * dv-38b: each planting is named ON its strip, as in the mockup: the crop NAME in a pill when the name, measured at its real glyph width, fits the strip; otherwise a numbered circle (1, 2, 3 in planting order)
 * and the page lists the same number in a legend under the drawing (`onUnfit` gives the ids). Never squeezed text. Placed at the strip's centre, turned with the outline.
 */
function SketchLabels({ points, rotation, marks, labels, onUnfit }: { points: string; rotation: number; marks: readonly PlantingMark[]; labels: Readonly<Record<string, string>>; onUnfit?: (ids: string[]) => void }) {
  const { x0, y0, w, h } = bounds(points);
  const rad = (rotation * Math.PI) / 180;
  const probe = useRef<SVGGElement>(null);
  const [widths, setWidths] = useState<Record<string, number> | undefined>(undefined);
  const key = marks.map((m) => `${m.id}:${labels[m.id] ?? ''}`).join('|');
  useLayoutEffect(() => {
    const out: Record<string, number> = {};
    for (const el of Array.from(probe.current?.querySelectorAll('text') ?? [])) out[el.getAttribute('data-id') ?? ''] = (el as SVGTextElement).getComputedTextLength();
    setWidths(out);
    const fonts = (document as Document & { fonts?: { ready: Promise<unknown> } }).fonts;
    void fonts?.ready.then(() => { const again: Record<string, number> = {}; for (const el of Array.from(probe.current?.querySelectorAll('text') ?? [])) again[el.getAttribute('data-id') ?? ''] = (el as SVGTextElement).getComputedTextLength(); setWidths(again); });
  }, [key]);
  const named = marks.filter((m) => (labels[m.id] ?? '') !== '');
  const widthOf = (m: PlantingMark): number | undefined => widths?.[m.id];
  const fit = (m: PlantingMark): boolean => { const wd = widthOf(m); return wd !== undefined && wd + PILL_PAD <= (m.to - m.from) * w; };
  const unfit = named.filter((m) => widths !== undefined && !fit(m)).map((m) => m.id);
  const unfitKey = unfit.join(',');
  useLayoutEffect(() => { onUnfit?.(unfitKey === '' ? [] : unfitKey.split(',')); }, [unfitKey]);
  return <g>
    <g ref={probe} visibility="hidden" aria-hidden="true">{named.map((m) => <text key={m.id} class="sketch-label" data-id={m.id}>{labels[m.id]}</text>)}</g>
    {widths !== undefined && named.map((m) => {
      const dx = x0 + ((m.from + m.to) / 2) * w - 170; const dy = y0 + h / 2 - 100;
      const cx = 170 + dx * Math.cos(rad) - dy * Math.sin(rad); const cy = 100 + dx * Math.sin(rad) + dy * Math.cos(rad);
      const wd = widthOf(m);
      if (wd !== undefined && fit(m)) {
        const text = wd;
        return <g key={m.id}>
          <rect class="sketch-pill" x={cx - text / 2 - PILL_INSET} y={cy - PILL_R} width={text + 2 * PILL_INSET} height={PILL_H} rx={PILL_R} />
          <text class="sketch-label" data-testid="sketch-label" x={cx} y={cy} text-anchor="middle" dominant-baseline="central">{labels[m.id]}</text>
        </g>;
      }
      const n = unfit.indexOf(m.id) + 1;
      return <g key={m.id}>
        <circle class="sketch-pill" cx={cx} cy={cy} r={MARKER_R} />
        <text class="sketch-label" data-testid="sketch-marker" x={cx} y={cy} text-anchor="middle" dominant-baseline="central">{n}</text>
      </g>;
    })}
  </g>;
}
