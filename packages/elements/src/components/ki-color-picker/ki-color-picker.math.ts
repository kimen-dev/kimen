export type KiColorPickerFormat = 'hex' | 'rgb' | 'hsl' | 'oklch';

export interface Hsv {
  hue: number;
  saturation: number;
  brightness: number;
}

type Channels = [number, number, number];
const NUMBER = /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?%?$/i;

export function unit(value: number): number {
  return Math.min(1, Math.max(0, value));
}

function degrees(value: number): number {
  return ((value % 360) + 360) % 360;
}

function hueChannels(hue: number, chroma: number, min: number): Channels {
  const offset = (n: number) => {
    const k = (n + degrees(hue) / 60) % 6;
    return min + chroma * (1 - Math.max(0, Math.min(k, 4 - k, 1)));
  };
  return [offset(5), offset(3), offset(1)];
}

function rgbToHsv([r, g, b]: Channels): Hsv {
  const max = Math.max(r, g, b);
  const delta = max - Math.min(r, g, b);
  const sector =
    delta === 0
      ? 0
      : max === r
        ? (g - b) / delta
        : max === g
          ? 2 + (b - r) / delta
          : 4 + (r - g) / delta;
  return { hue: degrees(sector * 60), saturation: max === 0 ? 0 : delta / max, brightness: max };
}

function oklchToRgb(lightness: number, chroma: number, hue: number): Channels {
  if (lightness === 0 || lightness === 1) return [lightness, lightness, lightness];
  const rad = (degrees(hue) * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  const linearRgb = (c: number): Channels => {
    const a = c * cos;
    const b = c * sin;
    const l = (lightness + 0.3963377774 * a + 0.2158037573 * b) ** 3;
    const m = (lightness - 0.1055613458 * a - 0.0638541728 * b) ** 3;
    const s = (lightness - 0.0894841775 * a - 1.291485548 * b) ** 3;
    return [
      4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
      -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
      -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
    ];
  };
  const inGamut = (channels: Channels) => channels.every((value) => value >= 0 && value <= 1);
  let rgb = linearRgb(chroma);
  if (!inGamut(rgb)) {
    // At fixed lightness and hue, reduce chroma to the sRGB boundary.
    let low = 0;
    let high = chroma;
    for (let iteration = 0; iteration < 24; iteration++) {
      const midpoint = (low + high) / 2;
      if (inGamut(linearRgb(midpoint))) low = midpoint;
      else high = midpoint;
    }
    rgb = linearRgb(low);
  }
  const encode = (value: number) =>
    unit(value <= 0.0031308 ? 12.92 * value : 1.055 * value ** (1 / 2.4) - 0.055);
  return [encode(rgb[0]), encode(rgb[1]), encode(rgb[2])];
}

function rgbToOklch([r, g, b]: Channels): Channels {
  const decode = (value: number) =>
    value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  const [red, green, blue] = [decode(r), decode(g), decode(b)];
  const l = Math.cbrt(0.4122214708 * red + 0.5363325363 * green + 0.0514459929 * blue);
  const m = Math.cbrt(0.2119034982 * red + 0.6806995451 * green + 0.1073969566 * blue);
  const s = Math.cbrt(0.0883024619 * red + 0.2817188376 * green + 0.6299787005 * blue);
  const lightness = unit(0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s);
  const a = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
  const yellow = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  const chroma = Math.hypot(a, yellow);
  return [
    lightness,
    chroma,
    chroma < 0.00001 ? 0 : degrees((Math.atan2(yellow, a) * 180) / Math.PI),
  ];
}

/** Accepts opaque sRGB hex, and space-separated RGB, HSL and OKLCH. */
export function parseColor(input: string): Hsv | undefined {
  const text = input.trim().toLowerCase();
  const hex = /^#?([\da-f]{3}|[\da-f]{6})$/.exec(text)?.[1];
  if (hex) {
    const expanded = hex.length === 3 ? hex.replace(/./g, '$&$&') : hex;
    const channel = (offset: number) =>
      Number.parseInt(expanded.slice(offset, offset + 2), 16) / 255;
    return rgbToHsv([channel(0), channel(2), channel(4)]);
  }
  const match = /^(rgb|hsl|oklch)\(([^()]*)\)$/.exec(text);
  if (!match?.[2]) return undefined;
  const parts = match[2].trim().split(/\s+/);
  const [first, second, third] = parts;
  if (
    parts.length !== 3 ||
    !first ||
    !second ||
    !third ||
    !parts.every((part) => NUMBER.test(part))
  )
    return undefined;
  const [x, y, z] = [Number.parseFloat(first), Number.parseFloat(second), Number.parseFloat(third)];
  if (![x, y, z].every(Number.isFinite)) return undefined;
  if (match[1] === 'rgb') {
    const channel = (raw: string, value: number) => unit(value / (raw.endsWith('%') ? 100 : 255));
    return rgbToHsv([channel(first, x), channel(second, y), channel(third, z)]);
  }
  if (match[1] === 'hsl') {
    if (first.endsWith('%') || !second.endsWith('%') || !third.endsWith('%')) return undefined;
    const lightness = unit(z / 100);
    const chroma = (1 - Math.abs(2 * lightness - 1)) * unit(y / 100);
    return rgbToHsv(hueChannels(x, chroma, lightness - chroma / 2));
  }
  if (third.endsWith('%')) return undefined;
  const chroma = unit(y / (second.endsWith('%') ? 100 : 0.4)) * 0.4;
  return rgbToHsv(oklchToRgb(unit(x / (first.endsWith('%') ? 100 : 1)), chroma, z));
}

export function formatColor(color: Hsv, format: KiColorPickerFormat = 'hex'): string {
  const { hue, saturation, brightness } = color;
  const chroma = brightness * saturation;
  const rgb = hueChannels(hue, chroma, brightness - chroma);
  const bytes = rgb.map((value) => Math.round(unit(value) * 255));
  const round = (value: number) => String(Number(value.toFixed(5)));
  switch (format) {
    case 'rgb':
      return `rgb(${bytes.join(' ')})`;
    case 'hsl': {
      const lightness = brightness - chroma / 2;
      const scale = 1 - Math.abs(2 * lightness - 1);
      const hslSaturation = scale === 0 ? 0 : chroma / scale;
      return `hsl(${round(degrees(hue))} ${round(hslSaturation * 100)}% ${round(lightness * 100)}%)`;
    }
    case 'oklch': {
      const [l, c, h] = rgbToOklch(rgb);
      return `oklch(${round(l)} ${round(c)} ${round(h)})`;
    }
    default:
      return `#${bytes.map((value) => value.toString(16).padStart(2, '0')).join('')}`;
  }
}
