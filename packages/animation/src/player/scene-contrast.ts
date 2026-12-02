import type { PaintRole } from '../engine/stage.js';

type Paint = readonly [number, number, number, number];

const transparent: Paint = [0, 0, 0, 0];
const neutralInk = new Set([
  'var(--_scene-ink)',
  'var(--_scene-ink-muted)',
  'var(--_scene-ink-subtle)',
]);
const neutralFill = new Set([
  'var(--_scene-node)',
  'var(--_scene-node-muted)',
  'var(--_scene-surface)',
]);

function over(front: Paint, back: Paint, opacity = 1): Paint {
  const alpha = front[3] * opacity;
  const remainder = back[3] * (1 - alpha);
  const total = alpha + remainder;
  if (!total) return transparent;
  return [
    (front[0] * alpha + back[0] * remainder) / total,
    (front[1] * alpha + back[1] * remainder) / total,
    (front[2] * alpha + back[2] * remainder) / total,
    total,
  ];
}

function luminance(paint: Paint, delta = 0): number {
  const linear = (channel: number) => {
    const c = Math.max(0, Math.min(1, channel + delta));
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * linear(paint[0]) + 0.7152 * linear(paint[1]) + 0.0722 * linear(paint[2]);
}

function floor(front: Paint, fill: Paint, scene: Paint, minimum: number): number {
  const combined = over(front, fill);
  let low = 0;
  let high = 1;
  for (let i = 0; i < 12; i += 1) {
    const opacity = (low + high) / 2;
    const a = over(combined, scene, opacity);
    const b = over(fill, scene, opacity);
    const [brighter, darker] = luminance(a) >= luminance(b) ? [a, b] : [b, a];
    // Bound the loss from quantizing either painted channel to eight bits.
    const ratio = (luminance(brighter, -1 / 255) + 0.05) / (luminance(darker, 1 / 255) + 0.05);
    if (ratio < minimum) low = opacity;
    else high = opacity;
  }
  return high;
}

/** Resolve the actual painted foreground and backing colors of a dimmed part. */
export function sceneContrastLimit(svg: SVGSVGElement, moreContrast = () => false) {
  const canvas = svg.ownerDocument.createElement('canvas');
  canvas.width = 1;
  canvas.height = 1;
  const context = canvas.getContext('2d', { willReadFrequently: true });
  const win = svg.ownerDocument.defaultView;
  if (!context || !win) return () => 1;
  const colors = new Map<string, Paint>();
  const floors = new Map<string, number>();
  const resolve = (color: string): Paint => {
    if (color === 'none') return transparent;
    const cached = colors.get(color);
    if (cached) return cached;
    context.clearRect(0, 0, 1, 1);
    context.fillStyle = 'transparent';
    context.fillStyle = color;
    context.fillRect(0, 0, 1, 1);
    const pixel = context.getImageData(0, 0, 1, 1).data;
    const paint: Paint = [
      (pixel[0] ?? 0) / 255,
      (pixel[1] ?? 0) / 255,
      (pixel[2] ?? 0) / 255,
      (pixel[3] ?? 0) / 255,
    ];
    if (colors.size >= 512) colors.clear();
    colors.set(color, paint);
    return paint;
  };
  return (element: SVGElement, role: PaintRole): number => {
    const background = win.getComputedStyle(svg).backgroundColor;
    const scene = resolve(background);
    if (scene[3] !== 1) return 1;
    const style = win.getComputedStyle(element);
    const shape = element.querySelector<SVGElement>('rect, polygon');
    const texts = [...element.querySelectorAll('text, tspan')];
    if (element.localName === 'text') texts.unshift(element);
    const limit = (color: string, fill: string, minimum: number) => {
      const ink = resolve(color);
      if (!ink[3]) return 0;
      const key = JSON.stringify([color, fill, background, minimum]);
      const value = floors.get(key) ?? floor(ink, resolve(fill), scene, minimum);
      if (floors.size >= 512) floors.clear();
      floors.set(key, value);
      return value;
    };
    if (texts.length) {
      const shapePaint = shape ? win.getComputedStyle(shape) : undefined;
      const fill = shapePaint?.fill ?? 'none';
      const boundary = role === 'connector' ? limit(shapePaint?.stroke ?? 'none', 'none', 3) : 0;
      const enhanced = moreContrast() && (!shape || neutralFill.has(shape.style.fill));
      return Math.max(
        boundary,
        ...texts.map((text) => {
          const styledText = text.localName === 'text' ? text : text.parentElement;
          const ink = (styledText as SVGElement | null)?.style.fill ?? '';
          const neutral = text.localName === 'text' || !text.hasAttribute('fill');
          return limit(
            win.getComputedStyle(text).fill,
            fill,
            enhanced && neutral && neutralInk.has(ink) ? 7 : 4.5,
          );
        }),
      );
    }
    const graphic = element.querySelector('circle, path, rect, polygon');
    const painted = graphic ? win.getComputedStyle(graphic) : style;
    return role === 'connector'
      ? limit(painted.stroke, 'none', 3)
      : Math.max(limit(painted.fill, 'none', 3), limit(painted.stroke, 'none', 3));
  };
}
