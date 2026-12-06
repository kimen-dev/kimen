import type { ReactElement } from 'react';
import { View } from 'react-native';
import type { ViewStyle } from 'react-native';

import { useNativeFocus } from './native-focus.js';
import { useThemeContext } from './theme-context.js';

function outline(radius: number, inset: number, width: number, ink: string): ViewStyle {
  return {
    position: 'absolute',
    start: inset,
    end: inset,
    top: inset,
    bottom: inset,
    borderRadius: radius - inset,
    borderWidth: width,
    borderColor: ink,
  };
}

function OutlineLayer({ style }: { readonly style: ViewStyle }): ReactElement {
  return (
    <View
      pointerEvents="none"
      importantForAccessibility="no-hide-descendants"
      accessibilityElementsHidden
      style={style}
    />
  );
}

type FocusTokens = Pick<
  ReturnType<typeof useThemeContext>['value']['tokens'],
  'ki-focus-ring-color' | 'ki-focus-ring-width' | 'ki-focus-ring-offset'
>;

export function focusOutline(tokens: FocusTokens, focused: boolean): ViewStyle | undefined {
  return focused
    ? {
        outlineColor: tokens['ki-focus-ring-color'],
        outlineWidth: tokens['ki-focus-ring-width'],
        outlineOffset: tokens['ki-focus-ring-offset'],
      }
    : undefined;
}

export function useFocusOutline() {
  const { tokens } = useThemeContext().value;
  const { focused, focusEvents: events } = useNativeFocus();
  return {
    events,
    outline: focusOutline(tokens, focused),
  };
}

/** Focus paint for a content action, including Android versions without outset shadows. */
export function ContentFocus({ radius }: { readonly radius: number }): ReactElement {
  const { tokens } = useThemeContext().value;
  const offset = tokens['ki-focus-ring-offset'];
  const width = tokens['ki-focus-ring-width'];
  const outer = offset + width;

  return (
    <>
      <OutlineLayer style={outline(radius, -offset, offset, tokens['ki-surface-inverse-black'])} />
      <OutlineLayer style={outline(radius, -outer, width, tokens['ki-focus-ring-color'])} />
    </>
  );
}

/** Contrasting adjacent strokes keep press feedback visible over arbitrary media. */
export function ImagePressOutline({ radius }: { readonly radius: number }): ReactElement {
  const { tokens } = useThemeContext().value;
  const width = tokens['ki-focus-ring-width'];
  const zero = tokens['ki-layout-spacing-zero'];
  return (
    <>
      <OutlineLayer style={outline(radius, zero, width, tokens['ki-surface-inverse-white'])} />
      <OutlineLayer
        style={outline(Math.max(radius, width), width, width, tokens['ki-surface-inverse-black'])}
      />
    </>
  );
}
