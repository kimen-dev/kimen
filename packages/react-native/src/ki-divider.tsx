import type { ReactElement } from 'react';
import { View } from 'react-native';

import { resolveKiDividerProps } from './generated/ki-divider.js';
import type { KiDividerProps } from './generated/ki-divider.js';
import { dividerKind, markKind } from './list-kinds.js';
import { useComponentTheme } from './theme-context.js';

export type { KiDividerProps } from './generated/ki-divider.js';

/** Draws a decorative rule across the available cross axis. */
export function KiDivider(props: KiDividerProps): ReactElement {
  const { orientation, testID } = resolveKiDividerProps(props);
  const { tokens } = useComponentTheme('ki-divider');
  const thickness = tokens['ki-divider-thickness'];
  const margin =
    Math.max(tokens['ki-divider-spacing'] - thickness, tokens['ki-layout-spacing-zero']) / 2;
  const vertical = orientation === 'vertical';
  return (
    <View
      testID={testID}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      focusable={false}
      pointerEvents="none"
      style={{
        alignSelf: 'stretch',
        width: vertical ? thickness : undefined,
        height: vertical ? undefined : thickness,
        marginStart: vertical ? margin : undefined,
        marginEnd: vertical ? margin : undefined,
        marginVertical: vertical ? undefined : margin,
        backgroundColor: tokens['ki-divider-color'],
        borderRadius: tokens['ki-divider-radius'],
      }}
    />
  );
}

markKind(KiDivider, dividerKind);
