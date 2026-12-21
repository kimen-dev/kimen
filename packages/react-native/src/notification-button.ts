import type { ComponentProps } from 'react';
import type { TextStyle, ViewStyle } from 'react-native';
import type { CompositeAction } from './composite-action.js';
import type { NativeBoxShadow, NativeTokens } from './generated/theme-types.js';

export function notificationButton(
  tokens: NativeTokens,
  variant: 'secondary' | 'quaternary',
  disabled = false,
  iconOnly = false,
  reducedMotion = false,
): Pick<ComponentProps<typeof CompositeAction>, 'focusStyle' | 'radius' | 'paint' | 'style'> {
  const palette = `ki-button-${variant}-neutral` as const;
  const state = disabled ? 'disabled' : 'rest';
  const fill = tokens[`${palette}-${state}-bg`];
  const ink = tokens[`${palette}-${state}-fg`];
  const bordered = iconOnly || variant === 'secondary';
  return {
    focusStyle: notificationFocus(tokens),
    radius: tokens['ki-button-xs-radius'],
    paint: {
      fill,
      ink,
      hoverFill: tokens[`${palette}-hover-bg`] ?? fill,
      hoverOverlay: variant === 'secondary' ? tokens['ki-button-secondary-hover-overlay'] : null,
      pressedFill: tokens[`${palette}-active-bg`],
      pressedOverlay: variant === 'secondary' ? tokens['ki-button-secondary-active-overlay'] : null,
      ...(!reducedMotion && { pressedScale: tokens['ki-motion-scale-pressed'] }),
    },
    style: {
      borderWidth: bordered ? tokens['ki-button-border-width'] : undefined,
      borderColor: bordered ? tokens[`${palette}-${state}-border`] : undefined,
      paddingHorizontal: tokens['ki-button-xs-padding-inline'],
      paddingVertical: tokens['ki-button-padding-block'],
      gap: tokens['ki-button-xs-gap'],
      alignSelf: 'flex-start' as const,
    },
  };
}

export function notificationButtonText(
  tokens: NativeTokens,
  boldText: boolean,
  ink: string,
): TextStyle {
  return {
    color: ink,
    fontFamily: tokens['ki-button-font-family'],
    fontSize: tokens['ki-button-xs-font-size'],
    lineHeight: tokens['ki-button-xs-line-height'],
    fontWeight: boldText
      ? tokens['ki-typography-weight-body-bold']
      : tokens['ki-button-font-weight'],
    flexShrink: 1,
  };
}

export function notificationFocus(
  tokens: NativeTokens,
  shadow: readonly NativeBoxShadow[] = [],
): ViewStyle {
  return {
    outlineColor: tokens['ki-focus-ring-color'],
    outlineWidth: tokens['ki-focus-ring-width'],
    outlineOffset: tokens['ki-focus-ring-offset'],
    boxShadow: [...shadow, ...tokens['ki-focus-primary']],
  };
}
