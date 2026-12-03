import { processColor } from 'react-native';
import type { ViewStyle } from 'react-native';

import type { NativeTokens } from './generated/theme-types.js';

export type FieldTag = 'ki-input' | 'ki-textarea';
export type FieldSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl';
type FieldMetric = FieldTag | `${FieldTag}-${Exclude<FieldSize, 'md'>}`;
type FieldAppearance = 'default' | 'filled' | 'outlined';
type FieldState = 'disabled' | 'invalid' | 'readonly' | 'focus' | 'rest';

// CSS color-mix(in srgb) interpolates premultiplied channel values.
function mixColor(from: string, to: string, weight: number): string {
  if (weight <= 0) return from;
  if (weight >= 1) return to;
  const start = processColor(from);
  const end = processColor(to);
  if (typeof start !== 'number' || typeof end !== 'number') return from;
  const startAlpha = (start >>> 24) * (1 - weight);
  const endAlpha = (end >>> 24) * weight;
  const alpha = startAlpha + endAlpha;
  if (!alpha) return from;
  const channel = (shift: number): number =>
    Math.round(
      (((start >>> shift) & 255) * startAlpha + ((end >>> shift) & 255) * endAlpha) / alpha,
    );
  const rgba = [channel(16), channel(8), channel(0), alpha / 255];
  return `rgba(${rgba.join(', ')})`;
}

export function textFieldAppearance(
  tokens: NativeTokens,
  tag: FieldTag,
  metric: FieldMetric,
  appearance: FieldAppearance | undefined,
  state: FieldState,
  focused: boolean,
): { shell: ViewStyle; ink: string; placeholder: string } {
  const variant = appearance === 'filled' || appearance === 'outlined' ? appearance : undefined;
  const filled = variant === 'filled';
  const outlinedWidth =
    variant === 'outlined' ? tokens[`${tag}-appearance-border-width`] : undefined;
  const restBorderState = state === 'focus' ? 'rest' : state;
  const activeFocus = focused && state !== 'disabled';
  const ringColor = tokens[`${tag}-focus-ring-color`];
  const explicit = state === 'disabled' || state === 'invalid' ? undefined : variant;
  const stateMix = state === 'readonly' ? tokens[`${tag}-appearance-state-mix`] : 0;
  const border = tokens[`${tag}-${restBorderState}-border`];
  const background = tokens[`${tag}-${state}-bg`];
  const ink = tokens[`${tag}-${state}-fg`];
  const placeholder = tokens[`${tag}-${state}-placeholder-fg`];
  const borderColor = explicit
    ? mixColor(
        explicit === 'filled'
          ? tokens[`${tag}-filled-indicator`]
          : tokens[`${tag}-outlined-border`],
        border,
        stateMix,
      )
    : border;
  const radius = variant ? tokens[`${metric}-${variant}-radius`] : tokens[`${metric}-radius`];
  const endRadius = filled ? radius * tokens[`${tag}-filled-end-radius-scale`] : undefined;
  const inlineWidth = filled ? tokens[`${tag}-filled-border-inline-width`] : outlinedWidth;
  const topWidth = filled ? tokens[`${tag}-filled-border-block-start-width`] : outlinedWidth;
  const bottomWidth = filled
    ? tokens[`${tag}-filled-border-block-end-width`]
    : (outlinedWidth ?? tokens[`${tag}-border-block-end-width`]);
  const strength = tokens[`${tag}-filled-focus-indicator-strength`];
  const withIndicator = filled && activeFocus;
  const focusedWidth =
    bottomWidth * (1 - strength) + tokens[`${tag}-filled-focus-width`] * strength;

  return {
    shell: {
      borderRadius: radius,
      borderBottomStartRadius: endRadius,
      borderBottomEndRadius: endRadius,
      backgroundColor: explicit
        ? mixColor(tokens[`${tag}-${explicit}-bg`], background, stateMix)
        : background,
      borderColor,
      borderStartWidth: inlineWidth ?? tokens[`${tag}-border-inline-start-width`],
      borderEndWidth: inlineWidth ?? tokens[`${tag}-border-inline-end-width`],
      borderTopWidth: topWidth ?? tokens[`${tag}-border-block-start-width`],
      borderBottomWidth: withIndicator ? focusedWidth : bottomWidth,
      borderBottomColor: withIndicator ? mixColor(borderColor, ringColor, strength) : undefined,
      boxShadow:
        state === 'invalid'
          ? tokens[`${tag}-invalid-ring`]
          : activeFocus
            ? tokens[`${tag}-focus-ring-shadow`]
            : undefined,
      outlineColor: activeFocus ? ringColor : undefined,
      outlineWidth: activeFocus ? tokens[`${tag}-focus-ring-width`] : undefined,
      outlineOffset: activeFocus ? tokens[`${tag}-focus-ring-offset`] : undefined,
    },
    ink: explicit ? mixColor(tokens[`${tag}-${explicit}-fg`], ink, stateMix) : ink,
    placeholder: explicit
      ? mixColor(tokens[`${tag}-${explicit}-placeholder-fg`], placeholder, stateMix)
      : placeholder,
  };
}
