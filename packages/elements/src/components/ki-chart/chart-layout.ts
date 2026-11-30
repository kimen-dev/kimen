import type { Band, Datum, Series } from './chart-data';
import { linear, ticks, type Point } from './chart-math';

export interface PlotTarget {
  point: Point;
  title: string;
  values: Datum[];
  box?: readonly [number, number, number, number];
  arc?: { center: Point; inner: number; outer: number; start: number; end: number };
}

export interface PlotContext {
  width: number;
  height: number;
  rtl: boolean;
  bands: Band[];
  series: Series[];
  xText: (value: Datum['category']) => string;
  xTick: (value: Datum['category']) => string;
  yText: (value: number) => string;
  yTick: (value: number) => string;
}

export function numericAxis(
  domain: Point,
  range: Point,
  count?: number,
): { values: number[]; at: (value: number) => number } {
  const values = ticks(domain, count);
  return { values, at: linear([values[0] ?? domain[0], values.at(-1) ?? domain[1]], range) };
}

export function hitTest(
  targets: readonly PlotTarget[],
  x: number,
  y: number,
  trend: boolean,
): number {
  let nearest = -1;
  let distance = trend ? Infinity : 18;
  for (const [index, { box, arc, point }] of targets.entries()) {
    if (box) {
      if (x >= box[0] && y >= box[1] && x <= box[0] + box[2] && y <= box[1] + box[3]) return index;
    } else if (arc) {
      const dx = x - arc.center[0];
      const dy = y - arc.center[1];
      const radius = Math.hypot(dx, dy);
      const angle = (Math.atan2(dx, -dy) + 2 * Math.PI) % (2 * Math.PI);
      if (
        radius >= arc.inner - 4 &&
        radius <= arc.outer + 4 &&
        angle >= arc.start &&
        angle <= arc.end
      )
        return index;
    } else {
      const delta = trend ? Math.abs(x - point[0]) : Math.hypot(x - point[0], y - point[1]);
      if (delta < distance) {
        nearest = index;
        distance = delta;
      }
    }
  }
  return nearest;
}
