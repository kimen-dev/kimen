import type { ReactElement } from 'react';
import { View } from 'react-native';

import { resolveKiFeatureIconProps } from './generated/ki-feature-icon.js';
import type { KiFeatureIconProps } from './generated/ki-feature-icon.js';
import { GlyphPresentationContext } from './glyph-presentation.js';
import { gradientPaint } from './gradient-paint.js';
import { useComponentTheme } from './theme-context.js';

export type { KiFeatureIconProps } from './generated/ki-feature-icon.js';

/** Centers a decorative glyph in a themed tile beside a heading. */
export function KiFeatureIcon(props: KiFeatureIconProps): ReactElement {
  const { children, shape, size, tone, testID } = resolveKiFeatureIconProps(props);
  const { direction, increasedContrast, tokens } = useComponentTheme('ki-feature-icon');
  const step =
    ['xs', 'sm', 'lg', 'xl'].includes(size) && size !== 'md' ? (`${size}-` as const) : '';
  const paint =
    ['primary', 'primary-light', 'info', 'success', 'warning', 'danger'].includes(tone) &&
    tone !== 'neutral'
      ? (`${tone}-` as const)
      : '';
  const extent = tokens[`ki-feature-icon-${step}size`];
  const ink = tokens[`ki-feature-icon-${paint}fg`];

  return (
    <View
      testID={testID}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      focusable={false}
      pointerEvents="none"
      style={{
        direction,
        width: extent,
        height: extent,
        alignItems: 'center',
        justifyContent: 'center',
        borderRadius:
          shape === 'circle'
            ? tokens['ki-feature-icon-circle-radius']
            : tokens[`ki-feature-icon-${step}radius`],
        backgroundColor: tokens[`ki-feature-icon-${paint}bg`],
        experimental_backgroundImage: increasedContrast
          ? undefined
          : gradientPaint(tokens['ki-feature-icon-bg-image'], ink),
        borderWidth: increasedContrast ? tokens['ki-focus-ring-width'] : undefined,
        borderColor: increasedContrast ? ink : undefined,
      }}
    >
      <GlyphPresentationContext.Provider value={{ size: extent / 2, color: ink }}>
        {children}
      </GlyphPresentationContext.Provider>
    </View>
  );
}
