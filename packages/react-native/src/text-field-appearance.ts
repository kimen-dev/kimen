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

interface DefaultFieldPaint {
  shell: ViewStyle & {
    backgroundColor: string;
    borderColor: string;
    borderStartWidth: number;
    borderEndWidth: number;
    borderTopWidth: number;
    borderBottomWidth: number;
  };
  ink: string;
  placeholder: string;
}

/** The shared default field treatment, also used by composite search fields. */
export function defaultTextFieldAppearance(
  tokens: NativeTokens,
  tag: FieldTag,
  metric: FieldMetric,
  state: FieldState,
  focused: boolean,
): DefaultFieldPaint {
  const activeFocus = focused && state !== 'disabled';
  const borderState = state === 'focus' ? 'rest' : state;
  return {
    shell: {
      borderRadius: tokens[`${metric}-radius`],
      backgroundColor: tokens[`${tag}-${state}-bg`],
      borderColor: tokens[`${tag}-${borderState}-border`],
      borderStartWidth: tokens[`${tag}-border-inline-start-width`],
      borderEndWidth: tokens[`${tag}-border-inline-end-width`],
      borderTopWidth: tokens[`${tag}-border-block-start-width`],
      borderBottomWidth: tokens[`${tag}-border-block-end-width`],
      boxShadow:
        state === 'invalid'
          ? tokens[`${tag}-invalid-ring`]
          : activeFocus
            ? tokens[`${tag}-focus-ring-shadow`]
            : undefined,
      outlineColor: activeFocus ? tokens[`${tag}-focus-ring-color`] : undefined,
      outlineWidth: activeFocus ? tokens[`${tag}-focus-ring-width`] : undefined,
      outlineOffset: activeFocus ? tokens[`${tag}-focus-ring-offset`] : undefined,
    },
    ink: tokens[`${tag}-${state}-fg`],
    placeholder: tokens[`${tag}-${state}-placeholder-fg`],
  };
}

export function textFieldAppearance(
  tokens: NativeTokens,
  tag: FieldTag,
  metric: FieldMetric,
  appearance: FieldAppearance | undefined,
  state: FieldState,
  focused: boolean,
): { shell: ViewStyle; ink: string; placeholder: string } {
  const base = defaultTextFieldAppearance(tokens, tag, metric, state, focused);
  if (appearance !== 'filled' && appearance !== 'outlined') return base;
  const filled = appearance === 'filled';
  const outlinedWidth = filled ? undefined : tokens[`${tag}-appearance-border-width`];
  const explicit = state === 'disabled' || state === 'invalid' ? undefined : appearance;
  const stateMix = state === 'readonly' ? tokens[`${tag}-appearance-state-mix`] : 0;
  const borderColor = explicit
    ? mixColor(
        explicit === 'filled'
          ? tokens[`${tag}-filled-indicator`]
          : tokens[`${tag}-outlined-border`],
        base.shell.borderColor,
        stateMix,
      )
    : base.shell.borderColor;
  const radius = tokens[`${metric}-${appearance}-radius`];
  const endRadius = filled ? radius * tokens[`${tag}-filled-end-radius-scale`] : undefined;
  const inlineWidth = filled ? tokens[`${tag}-filled-border-inline-width`] : outlinedWidth;
  const topWidth = filled ? tokens[`${tag}-filled-border-block-start-width`] : outlinedWidth;
  const bottomWidth = filled
    ? tokens[`${tag}-filled-border-block-end-width`]
    : (outlinedWidth ?? base.shell.borderBottomWidth);
  const strength = tokens[`${tag}-filled-focus-indicator-strength`];
  const withIndicator = filled && focused && state !== 'disabled';
  const focusedWidth =
    bottomWidth * (1 - strength) + tokens[`${tag}-filled-focus-width`] * strength;

  return {
    shell: {
      ...base.shell,
      borderRadius: radius,
      borderBottomStartRadius: endRadius,
      borderBottomEndRadius: endRadius,
      backgroundColor: explicit
        ? mixColor(tokens[`${tag}-${explicit}-bg`], base.shell.backgroundColor, stateMix)
        : base.shell.backgroundColor,
      borderColor,
      borderStartWidth: inlineWidth ?? base.shell.borderStartWidth,
      borderEndWidth: inlineWidth ?? base.shell.borderEndWidth,
      borderTopWidth: topWidth ?? base.shell.borderTopWidth,
      borderBottomWidth: withIndicator ? focusedWidth : bottomWidth,
      borderBottomColor: withIndicator
        ? mixColor(borderColor, tokens[`${tag}-focus-ring-color`], strength)
        : undefined,
    },
    ink: explicit ? mixColor(tokens[`${tag}-${explicit}-fg`], base.ink, stateMix) : base.ink,
    placeholder: explicit
      ? mixColor(tokens[`${tag}-${explicit}-placeholder-fg`], base.placeholder, stateMix)
      : base.placeholder,
  };
}
