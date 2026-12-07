// A translucent variant of a ramp step (`500-alpha-1` …, spec 001 S15) is
// authored as `color-mix(in srgb, {ramp.step} N%, transparent)`. With
// outputReferences the stylesheet keeps that expression, so the variant is
// recomputed on whatever element reassigns the step: a theme that redefines a
// ramp gets matching alphas for free. Its resolved value — what aliases and
// the token reference read — is the rgba() the browser computes for it: the
// step's channels at N% opacity (an sRGB mix with `transparent` is
// premultiplied, so the channels survive unchanged). Only this exact shape is
// resolved; any other mix keeps its unresolved value, which
// compositionDeclarations() (./scripts/theme-stylesheet.mjs) rejects, so it
// fails the build rather than resolve to a guess.
const COLOR_MIX = /^color-mix\(in srgb, (#[0-9a-f]{6}) ([1-9][0-9]?)%, transparent\)$/u;

/** The rgba() value of a supported colour mix; any other value unchanged. */
export function resolvedColorMix(value) {
  const match = COLOR_MIX.exec(value);
  if (match === null) return value;
  const [, hex, percent] = match;
  const channels = [1, 3, 5].map((start) => Number.parseInt(hex.slice(start, start + 2), 16));
  return `rgba(${channels.join(', ')}, ${Number(percent) / 100})`;
}

// Keep alpha at the RGB serializer's CSS precision and use hex for opaque ink.
export function cssColorString(rgb, hex) {
  return rgb.startsWith('rgba(') ? rgb : hex();
}
