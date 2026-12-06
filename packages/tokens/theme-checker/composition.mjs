import StyleDictionary from 'style-dictionary';
import { transformGroups, transforms } from 'style-dictionary/enums';

// Kimen owns the value format of its CSS sheets instead of inheriting it from
// Style Dictionary's predefined `css` transform group: every emitted value is
// part of the published token surface (public-api.json), and Style Dictionary
// 5.7 changed two of that group's transforms without a major version.
//   - `color/css` started printing the raw alpha channel
//     (`rgba(58, 58, 58, 0.10196078431372549)` for `#3a3a3a1a`). Kimen keeps
//     the two-decimal alpha (`0.1`), the percentage those 8-bit hex sources
//     approximate (0x1a ≈ 10%); every alpha the sources use today rounds back
//     to the same 8-bit value either way. Opaque colours stay lowercase hex.
//   - `time/seconds` started converting DTCG `duration` tokens too
//     (`150ms` → `0.15s`). Kimen keeps durations in their authored unit; the
//     transform still applies to legacy `time` tokens (there are none today).
// Both are pinned by scripts/style-dictionary-config.test.mjs.
const KIMEN_CSS_GROUP = 'kimen/css';
const KIMEN_COLOR_CSS = 'kimen/color/css';
const KIMEN_COLOR_MIX = 'kimen/color/mix';
const KIMEN_TIME_SECONDS = 'kimen/time/seconds';
const KIMEN_SHADOW_CSS = 'kimen/shadow/css';
const predefined = StyleDictionary.hooks.transforms;
const colorCss = predefined[transforms.colorCss];
const colorRgb = predefined[transforms.colorRgb];
const colorHex = predefined[transforms.colorHex];
const timeSeconds = predefined[transforms.timeSeconds];
const shadowCss = predefined[transforms.shadowCssShorthand];

// The CSS keyword is only valid as a complete box-shadow. Keep disabled
// shadows usable as one layer in a list, including in composite token values.
const normalizeShadowLayer = (layer) =>
  typeof layer === 'string' && layer.trim().toLowerCase() === 'none' ? '0 0 #0000' : layer;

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
const isColorMix = (value) => typeof value === 'string' && value.startsWith('color-mix(');

/** The rgba() value of a supported colour mix; any other value unchanged. */
export function resolvedColorMix(value) {
  const match = COLOR_MIX.exec(value);
  if (match === null) return value;
  const [, hex, percent] = match;
  const channels = [1, 3, 5].map((start) => Number.parseInt(hex.slice(start, start + 2), 16));
  return `rgba(${channels.join(', ')}, ${Number(percent) / 100})`;
}

const resolveColorMix = (token, _platform, options) =>
  resolvedColorMix(options.usesDtcg ? token.$value : token.value);

const kimenCssHooks = {
  transforms: {
    [KIMEN_COLOR_MIX]: {
      type: 'value',
      transitive: true,
      filter: (token, options) =>
        (options.usesDtcg ? token.$type : token.type) === 'color' &&
        isColorMix(options.usesDtcg ? token.$value : token.value),
      transform: resolveColorMix,
    },
    [KIMEN_COLOR_CSS]: {
      type: colorCss.type,
      filter: (token, options) =>
        colorCss.filter(token, options) &&
        !isColorMix(options.usesDtcg ? token.$value : token.value),
      // color/rgb is rgba() with a two-decimal alpha unless the colour is
      // fully opaque, which is exactly when color/hex yields #rrggbb.
      transform: (token, platform, options) => {
        const rgb = colorRgb.transform(token, platform, options);
        return rgb.startsWith('rgba(') ? rgb : colorHex.transform(token, platform, options);
      },
    },
    [KIMEN_TIME_SECONDS]: {
      ...timeSeconds,
      filter: (token, options) => (options.usesDtcg ? token.$type : token.type) === 'time',
    },
    [KIMEN_SHADOW_CSS]: {
      ...shadowCss,
      transform: (token, platform, options) => {
        const key = options.usesDtcg ? '$value' : 'value';
        const value = token[key];
        const normalized = Array.isArray(value)
          ? value.map(normalizeShadowLayer)
          : normalizeShadowLayer(value);
        return shadowCss.transform({ ...token, [key]: normalized }, platform, options);
      },
    },
  },
  transformGroups: {
    [KIMEN_CSS_GROUP]: StyleDictionary.hooks.transformGroups[transformGroups.css].flatMap(
      (name) => {
        if (name === transforms.colorCss) return [KIMEN_COLOR_CSS, KIMEN_COLOR_MIX];
        if (name === transforms.timeSeconds) return [KIMEN_TIME_SECONDS];
        if (name === transforms.shadowCssShorthand) return [KIMEN_SHADOW_CSS];
        return [name];
      },
    ),
  },
};

const cssPlatform = { transformGroup: KIMEN_CSS_GROUP, prefix: '' };

export const cssComposition = { hooks: kimenCssHooks, platforms: { css: cssPlatform } };

const cssValueTransforms = kimenCssHooks.transformGroups[KIMEN_CSS_GROUP]
  .map((name) => kimenCssHooks.transforms[name] ?? predefined[name])
  .filter(({ type }) => type === 'value');

/** Project a resolved DTCG value through the same transforms as the CSS build. */
export function projectCssValue(type, value) {
  const options = { usesDtcg: true };
  const token = { $type: type ?? undefined, $value: value };
  for (const step of cssValueTransforms) {
    if (!step.filter || step.filter(token, options)) {
      token.$value = step.transform(token, cssPlatform, options);
    }
  }
  return String(token.$value);
}
