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

function linear(channel: number): number {
  const s = channel / 255;
  return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
}

function luminance({ red, green, blue }: Channels): number {
  return 0.2126 * linear(red) + 0.7152 * linear(green) + 0.0722 * linear(blue);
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
