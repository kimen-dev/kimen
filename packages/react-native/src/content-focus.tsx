import type { ReactElement } from 'react';
import { View } from 'react-native';
import type { ViewStyle } from 'react-native';

import { useThemeContext } from './theme-context.js';

/** Focus paint for a content action, including Android versions without outset shadows. */
export function ContentFocus({ radius }: { readonly radius: number }): ReactElement {
  const { tokens } = useThemeContext().value;
  const offset = tokens['ki-focus-ring-offset'];
  const width = tokens['ki-focus-ring-width'];
  const outer = offset + width;

  function ring(inset: number, borderWidth: number, borderColor: string): ViewStyle {
    return {
      position: 'absolute',
      start: -inset,
      end: -inset,
      top: -inset,
      bottom: -inset,
      borderRadius: radius + inset,
      borderWidth,
      borderColor,
    };
  }

  return (
    <>
      <View
        pointerEvents="none"
        importantForAccessibility="no-hide-descendants"
        accessibilityElementsHidden
        style={ring(offset, offset, tokens['ki-surface-inverse-black'])}
      />
      <View
        pointerEvents="none"
        importantForAccessibility="no-hide-descendants"
        accessibilityElementsHidden
        style={ring(outer, width, tokens['ki-focus-ring-color'])}
      />
    </>
  );
}
