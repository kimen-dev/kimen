import { processColor } from 'react-native';
import type { NativeTokens } from './generated/theme-types.js';

function channels(color: string) {
  const packed = processColor(color);
  if (typeof packed !== 'number') return undefined;
  return {
    alpha: (packed >>> 24) / 255,
    red: (packed >>> 16) & 255,
    green: (packed >>> 8) & 255,
    blue: packed & 255,
  };
}

type Channels = NonNullable<ReturnType<typeof channels>>;

function over(foreground: Channels, background: Channels): Channels {
  const weight = foreground.alpha;
  return {
    alpha: 1,
    red: foreground.red * weight + background.red * (1 - weight),
    green: foreground.green * weight + background.green * (1 - weight),
    blue: foreground.blue * weight + background.blue * (1 - weight),
  };
}

function rgb({ red, green, blue }: Channels): string {
  return `rgb(${String(Math.round(red))}, ${String(Math.round(green))}, ${String(Math.round(blue))})`;
}

export function formComposite(ink: string, surface: string): string {
  const foreground = channels(ink);
  const background = channels(surface);
  return foreground && background ? rgb(over(foreground, background)) : ink;
}

function linear(channel: number): number {
  const s = channel / 255;
  return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
}

function luminance({ red, green, blue }: Channels): number {
  return 0.2126 * linear(red) + 0.7152 * linear(green) + 0.0722 * linear(blue);
}

/** Compose a stack over its canvas without rounding between paint layers. */
export function formBackdrop(
  canvas: string,
  ...layers: string[]
): { color: string; contrast: (ink: string) => number } {
  const backdrop = layers.reduce((base, color) => {
    const layer = channels(color);
    return base && layer ? over(layer, base) : undefined;
  }, channels(canvas));
  return {
    color: backdrop ? rgb(backdrop) : canvas,
    contrast(ink: string) {
      const foreground = channels(ink);
      if (!foreground || !backdrop) return 0;
      const a = luminance(over(foreground, backdrop));
      const b = luminance(backdrop);
      return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
    },
  };
}

export function formContrast(ink: string, surface: string, underlay: string): number {
  const foreground = channels(ink);
  const background = channels(surface);
  const page = channels(underlay);
  if (!foreground || !background || !page) return 0;
  const result = over(background, page);
  const a = luminance(over(foreground, result));
  const b = luminance(result);
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}

export function surfaceOutlineInk(tokens: NativeTokens, surface: string): string {
  const page = tokens['ki-surface-s0'];
  const dark = tokens['ki-surface-black'];
  const light = tokens['ki-surface-white'];
  const contrast = formContrast(dark, surface, page);
  return contrast >= 3 || contrast >= formContrast(light, surface, page) ? dark : light;
}

export function formInk(
  tokens: NativeTokens,
  preferred: string,
  surface: string | readonly string[],
  minimum = 3,
): string {
  const page = tokens['ki-surface-s0'];
  const surfaces = typeof surface === 'string' ? [surface] : surface;
  const score = (ink: string) =>
    Math.min(...surfaces.map((background) => formContrast(ink, background, page)));
  if (score(preferred) >= minimum) return preferred;
  const dark = tokens['ki-surface-black'];
  const light = tokens['ki-surface-white'];
  return score(dark) >= score(light) ? dark : light;
}

/** Contrast between two fills painted over the same underlying surface. */
export function formFillContrast(first: string, second: string, surface: string): number {
  const underlay = channels(surface);
  const a = channels(first);
  const b = channels(second);
  if (!a || !b || !underlay) return 0;
  const light = luminance(over(a, underlay));
  const dark = luminance(over(b, underlay));
  return (Math.max(light, dark) + 0.05) / (Math.min(light, dark) + 0.05);
}

/** Resolve the authored press paint, with the shared pressed state layer as fallback. */
export function formPressed(
  tokens: NativeTokens,
  rest: string,
  pressed: string,
  surface: string,
): string {
  const underlay = channels(surface);
  const resting = channels(rest);
  if (!underlay || !resting) return pressed;
  const base = over(resting, underlay);
  if (formFillContrast(rest, pressed, surface) >= 1.02) return pressed;

  const layer = channels(tokens['ki-state-layer-pressed']);
  const inverse = channels(tokens['ki-surface-pressed-overlay-inverse']);
  if (!layer || !inverse) return pressed;
  const normalPaint = over(layer, base);
  const inversePaint = over(inverse, base);
  const from = luminance(base);
  const paint =
    Math.abs(luminance(normalPaint) - from) >= Math.abs(luminance(inversePaint) - from)
      ? normalPaint
      : inversePaint;
  return rgb(paint);
}
