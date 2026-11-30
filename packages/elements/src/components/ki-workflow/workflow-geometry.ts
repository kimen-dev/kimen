export interface Point {
  x: number;
  y: number;
}

export interface View extends Point {
  scale: number;
}

interface Bounds extends Point {
  width: number;
  height: number;
}

export const GRID = 16;
export const INITIAL_VIEW: View = { x: 0, y: 0, scale: 1 };

export const DIRECTIONS = {
  ArrowLeft: { x: -1, y: 0 },
  ArrowRight: { x: 1, y: 0 },
  ArrowUp: { x: 0, y: -1 },
  ArrowDown: { x: 0, y: 1 },
} as const;

export function pointInWorld(point: Point, view: View): Point {
  return { x: (point.x - view.x) / view.scale, y: (point.y - view.y) / view.scale };
}

export function edgeCurve(
  from: Point,
  to: Point,
  direction = 1,
): { path: string; midpoint: Point } {
  const offset = direction * Math.max(GRID * 2, Math.abs(to.x - from.x) / 2);
  return {
    path: `M${[from.x, from.y].join(',')} C${[
      [from.x + offset, from.y],
      [to.x - offset, to.y],
      [to.x, to.y],
    ]
      .map((point) => point.join(','))
      .join(' ')}`,
    midpoint: { x: (from.x + to.x) / 2, y: (from.y + to.y) / 2 },
  };
}

export function zoomAt(view: View, point: Point, factor: number): View {
  const scale = Math.max(0.5, Math.min(2, view.scale * factor));
  const anchor = pointInWorld(point, view);
  return { x: point.x - anchor.x * scale, y: point.y - anchor.y * scale, scale };
}

export function fitView(bounds: Bounds, width: number, height: number, padding: number): View {
  const scale = Math.max(
    0.5,
    Math.min(1, (width - 2 * padding) / bounds.width, (height - 2 * padding) / bounds.height),
  );
  return {
    x: (width - bounds.width * scale) / 2 - bounds.x * scale,
    y: (height - bounds.height * scale) / 2 - bounds.y * scale,
    scale,
  };
}

export function snap({ x, y }: Point): Point {
  const step = GRID / 2;
  return { x: Math.round(x / step) * step, y: Math.round(y / step) * step };
}

export function pinchView(view: View, before: Point, after: Point, factor: number): View {
  const zoomed = zoomAt(view, before, factor);
  return { ...zoomed, x: zoomed.x + after.x - before.x, y: zoomed.y + after.y - before.y };
}
