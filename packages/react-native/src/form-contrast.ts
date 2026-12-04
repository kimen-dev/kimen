import { processColor } from 'react-native';
import { contrastEndpoints } from './generated/contrast-endpoints.js';
import type { NativeScheme, NativeTokens } from './generated/theme-types.js';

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

export function formOpaqueBase(color: string, scheme: NativeScheme): string {
  const base = channels(color);
  if (base?.alpha === 1) return color;
  const fallback = scheme === 'dark' ? contrastEndpoints.black : contrastEndpoints.white;
  const backdrop = channels(fallback);
  return base && backdrop ? rgb(over(base, backdrop)) : fallback;
}

function linear(channel: number): number {
  const s = channel / 255;
  return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
}

function luminance({ red, green, blue }: Channels): number {
  return 0.2126 * linear(red) + 0.7152 * linear(green) + 0.0722 * linear(blue);
}

function contrastOn(ink: string, backdrop: Channels): number {
  const foreground = channels(ink);
  if (!foreground) return 0;
  const a = luminance(over(foreground, backdrop)) + 0.05;
  const b = luminance(backdrop) + 0.05;
  return a >= b ? a / b : b / a;
}

export function formContrast(ink: string, surface: string, underlay: string): number {
  const background = channels(surface);
  const page = channels(underlay);
  return background && page ? contrastOn(ink, over(background, page)) : 0;
}

export function surfaceOutlineInk(tokens: NativeTokens, surface: string): string {
  const page = tokens['ki-surface-s0'];
  const dark = tokens['ki-surface-black'];
  const light = tokens['ki-surface-white'];
  const contrast = formContrast(dark, surface, page);
  return contrast >= 3 || contrast >= formContrast(light, surface, page) ? dark : light;
}

function themeInk(
  tokens: NativeTokens,
  preferred: string,
  score: (ink: string) => number,
  minimum: number,
): string {
  if (score(preferred) >= minimum) return preferred;
  const dark = tokens['ki-surface-black'];
  const light = tokens['ki-surface-white'];
  return score(dark) >= score(light) ? dark : light;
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
  return themeInk(tokens, preferred, score, minimum);
}

function formReadableInk(
  tokens: NativeTokens,
  preferred: string,
  surface: string,
  minimum: number,
  fills: readonly (string | undefined)[],
): string {
  const base = channels(surface);
  if (!base) return preferred;
  const backdrop = fills.reduce((background, fill) => {
    const layer = fill === undefined ? undefined : channels(fill);
    return layer ? over(layer, background) : background;
  }, base);
  const contrast = (color: string) => contrastOn(color, backdrop);
  const ink = themeInk(tokens, preferred, contrast, minimum);
  if (contrast(ink) >= minimum) return ink;
  // For a single opaque backdrop, one absolute endpoint always reaches 4.5:1.
  const { black, white } = contrastEndpoints;
  return contrast(black) >= contrast(white) ? black : white;
}

/** Resolve readable text on an opaque backing and an optional translucent fill. */
export function formTextInk(
  tokens: NativeTokens,
  preferred: string,
  surface: string,
  ...fills: (string | undefined)[]
): string {
  return formReadableInk(tokens, preferred, surface, 4.5, fills);
}

/** Resolve a focus indicator against the opaque surface immediately behind it. */
export function formFocusInk(
  tokens: NativeTokens,
  preferred: string,
  surface: string,
  ...fills: (string | undefined)[]
): string {
  return formReadableInk(tokens, preferred, surface, 3, fills);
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
