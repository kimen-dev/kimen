import type { Band, Datum, Series } from './chart-data';
import { linear, ticks, type Point } from './chart-math';

export interface PlotTarget {
  point: Point;
  title: string;
  text?: string;
  rowSummary?: string | undefined;
  values: Datum[];
  extra?: readonly { label: string; text: string }[];
  summary?: { value: number | undefined; share: number };
  box?: readonly [number, number, number, number];
  arc?: { center: Point; inner: number; outer: number; start: number; end: number };
}

export interface PlotContext {
  locale?: string | undefined;
  width: number;
  height: number;
  rtl: boolean;
  bands: Band[];
  series: Series[];
  xText: (value: Datum['category']) => string;
  yText: (value: Datum['category']) => string;
  yTick: (value: number, interval?: number) => string;
  xTick: (value: Datum['category'], interval?: number) => string;
}

export interface NumericAxis {
  values: number[];
  interval: number;
  at: (value: number) => number;
}

export function numericAxis(domain: Point, range: Point, count?: number): NumericAxis {
  const values = ticks(domain, count);
  let interval = Infinity;
  for (let index = 1; index < values.length; index++) {
    interval = Math.min(interval, (values[index] ?? 0) - (values[index - 1] ?? 0));
  }
  return {
    values,
    interval,
    at: linear(
      [
        Math.min(values[0] ?? domain[0], domain[0]),
        Math.max(values.at(-1) ?? domain[1], domain[1]),
      ],
      range,
    ),
  };
}

export function hitTest(
  targets: readonly PlotTarget[],
  x: number,
  y: number,
  trend: boolean,
  minTargetSize = 0,
): number {
  let nearest = -1;
  let distance = trend ? Infinity : Math.max(18, minTargetSize / 2);
  for (const [index, { box, arc, point }] of targets.entries()) {
    if (box) {
      if (x >= box[0] && y >= box[1] && x <= box[0] + box[2] && y <= box[1] + box[3]) return index;
    } else if (arc) {
      const dx = x - arc.center[0];
      const dy = y - arc.center[1];
      const radius = Math.hypot(dx, dy);
      const angle = (Math.atan2(dx, -dy) + 2 * Math.PI) % (2 * Math.PI);
      const margin = Math.max(4, (minTargetSize - (arc.outer - arc.inner)) / 2);
      if (
        radius >= arc.inner - margin &&
        radius <= arc.outer + margin &&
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
