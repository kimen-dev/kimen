// A translucent ramp variant (spec 001 S15) is an sRGB mix of its step with
// `transparent`. The mix is premultiplied, so the step's channels survive and
// only its alpha scales: exactly the rgba() a literal variant spelled. No other
// mix is a token shape, so no other mix is accepted.
const COLOR_MIX = /^color-mix\(\s*in srgb\s*,\s*(.+?)\s+(\d+(?:\.\d+)?)%\s*,\s*transparent\s*\)$/u;

const HEX = /^#([0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/u;
const CHANNEL = String.raw`[+-]?(?:\d+(?:\.\d+)?|\.\d+)%?`;
const COMMA_RGB = new RegExp(
  String.raw`^rgba?\(\s*(${CHANNEL})\s*,\s*(${CHANNEL})\s*,\s*(${CHANNEL})(?:\s*,\s*(${CHANNEL}))?\s*\)$`,
  'u',
);
const SPACE_RGB = new RegExp(
  String.raw`^rgba?\(\s*(${CHANNEL})\s+(${CHANNEL})\s+(${CHANNEL})(?:\s*/\s*(${CHANNEL}))?\s*\)$`,
  'u',
);

function channel(part, max) {
  return part.endsWith('%') ? (Number(part.slice(0, -1)) * max) / 100 : Number(part);
}

export function parseColor(value) {
  const color = String(value).trim().toLowerCase();
  if (color === 'transparent') return { r: 0, g: 0, b: 0, a: 0 };
  const mix = COLOR_MIX.exec(color);
  if (mix && Number(mix[2]) <= 100) {
    const step = parseColor(mix[1]);
    return { ...step, a: (step.a * Number(mix[2])) / 100 };
  }
  const hex = HEX.exec(color);
  if (hex) {
    const raw = hex[1].length <= 4 ? [...hex[1]].map((part) => part + part).join('') : hex[1];
    const [r, g, b, alpha = 255] = raw.match(/../gu).map((part) => Number.parseInt(part, 16));
    return { r, g, b, a: alpha / 255 };
  }
  const rgb = COMMA_RGB.exec(color) ?? SPACE_RGB.exec(color);
  if (rgb) {
    const [r, g, b] = rgb.slice(1, 4).map((part) => channel(part, 255));
    const a = channel(rgb[4] ?? '1', 1);
    if ([r, g, b].every((part) => part >= 0 && part <= 255) && a >= 0 && a <= 1) {
      return { r, g, b, a };
    }
  }
  throw new Error(`Unsupported color value: ${JSON.stringify(value)}`);
}

export function assertOpaqueBase(value, profile) {
  let alpha;
  if (value && typeof value === 'object' && 'colorSpace' in value) {
    alpha = value.alpha ?? 1;
  } else {
    try {
      alpha = parseColor(value).a;
    } catch {
      // An unresolved or unsupported base cannot establish an opaque backdrop.
    }
  }
  if (alpha !== 1) {
    throw new Error(`${profile}: ki-surface-base must be opaque, got ${JSON.stringify(value)}`);
  }
}

export function compositeOver(foreground, background) {
  const backgroundAlpha = background.a * (1 - foreground.a);
  const alpha = foreground.a + backgroundAlpha;

  if (alpha === 0) {
    return { r: 0, g: 0, b: 0, a: 0 };
  }

  return {
    r: (foreground.r * foreground.a + background.r * backgroundAlpha) / alpha,
    g: (foreground.g * foreground.a + background.g * backgroundAlpha) / alpha,
    b: (foreground.b * foreground.a + background.b * backgroundAlpha) / alpha,
    a: alpha,
  };
}

export function relativeLuminance(color) {
  const channels = [color.r, color.g, color.b].map((channel) => {
    const normalized = channel / 255;
    return normalized <= 0.04045 ? normalized / 12.92 : ((normalized + 0.055) / 1.055) ** 2.4;
  });

  return channels[0] * 0.2126 + channels[1] * 0.7152 + channels[2] * 0.0722;
}

export function contrastRatio(foreground, background) {
  const opaqueForeground = foreground.a < 1 ? compositeOver(foreground, background) : foreground;
  const lighter = Math.max(relativeLuminance(opaqueForeground), relativeLuminance(background));
  const darker = Math.min(relativeLuminance(opaqueForeground), relativeLuminance(background));

  return (lighter + 0.05) / (darker + 0.05);
}
