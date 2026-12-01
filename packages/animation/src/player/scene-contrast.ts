import type { PaintRole } from '../engine/stage.js';

type Paint = readonly [number, number, number, number];

const opacity = (foreground: Paint, behind: Paint, scale = 1): Paint => {
  const alpha = foreground[3] * scale;
  return [
    foreground[0] * alpha + behind[0] * (1 - alpha),
    foreground[1] * alpha + behind[1] * (1 - alpha),
    foreground[2] * alpha + behind[2] * (1 - alpha),
    1,
  ];
};

function luminance(paint: Paint): number {
  const linear = (channel: number) =>
    channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  return 0.2126 * linear(paint[0]) + 0.7152 * linear(paint[1]) + 0.0722 * linear(paint[2]);
}

function ratio(front: Paint, back: Paint): number {
  const first = luminance(front);
  const second = luminance(back);
  return (Math.max(first, second) + 0.05) / (Math.min(first, second) + 0.05);
}

function floor(front: Paint, fill: Paint, scene: Paint, minimum: number): number {
  let low = 0;
  let high = 1;
  for (let i = 0; i < 12; i += 1) {
    const value = (low + high) / 2;
    const paintedBack = opacity(fill, scene, value);
    const paintedFront = opacity(opacity(front, fill), scene, value);
    // Leave room for the SVG compositor to round each channel to eight bits.
    if (ratio(paintedFront, paintedBack) < minimum + 0.025) low = value;
    else high = value;
  }
  return high;
}

const full = { text: 1, mark: 1, connector: 1, composite: 1 } as const;

/** Resolve authored paint before frame evaluation. A theme rebuild resamples it. */
export function sceneContrastLimits(svg: SVGSVGElement): Readonly<Record<PaintRole, number>> {
  const canvas = svg.ownerDocument.createElement('canvas');
  canvas.width = 1;
  canvas.height = 1;
  const context = canvas.getContext('2d', { willReadFrequently: true });
  const win = svg.ownerDocument.defaultView;
  if (!context || !win) return full;
  const probe = svg.ownerDocument.createElementNS(svg.namespaceURI, 'path') as SVGPathElement;
  svg.append(probe);
  const colors = new Map<string, Paint>();
  const resolve = (role: string): Paint => {
    const cached = colors.get(role);
    if (cached) return cached;
    probe.style.fill = `var(--_scene-${role})`;
    const computed = win.getComputedStyle(probe).fill;
    context.clearRect(0, 0, 1, 1);
    context.fillStyle = computed;
    context.fillRect(0, 0, 1, 1);
    const pixel = context.getImageData(0, 0, 1, 1).data;
    const paint: Paint = [
      (pixel[0] ?? 0) / 255,
      (pixel[1] ?? 0) / 255,
      (pixel[2] ?? 0) / 255,
      (pixel[3] ?? 0) / 255,
    ];
    colors.set(role, paint);
    return paint;
  };
  try {
    const scene = resolve('surface');
    if (scene[3] !== 1) return full;
    const text = Math.max(
      ...['ink', 'ink-muted', 'ink-subtle', 'accent-text', 'positive-text', 'negative-text'].map(
        (ink) => floor(resolve(ink), scene, scene, 4.5),
      ),
    );
    const blended = ['node', 'accent-soft', 'positive-soft', 'negative-soft'].flatMap((fill) =>
      ['ink', 'ink-muted'].map((ink) => floor(resolve(ink), resolve(fill), scene, 4.5)),
    );
    const mark = Math.max(
      ...['mark', 'accent', 'series-1', 'series-2', 'series-3', 'series-4'].map((color) =>
        floor(resolve(color), scene, scene, 3),
      ),
    );
    const connector = floor(resolve('connector'), scene, scene, 3);
    return { text, mark, connector, composite: Math.max(text, mark, connector, ...blended) };
  } finally {
    probe.remove();
  }
}
