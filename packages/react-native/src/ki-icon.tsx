import { getIcon } from '#kimen-shared/icon-registry';
import { use } from 'react';
import type { ReactElement } from 'react';
import { SvgXml } from 'react-native-svg';

import { resolveKiIconProps } from './generated/ki-icon.js';
import type { KiIconProps } from './generated/ki-icon.js';
import { GlyphPresentationContext } from './glyph-presentation.js';
import { iconAccessibilityLabel, iconAccessibilityMarker } from './icon-accessibility.js';
import { useComponentTheme } from './theme-context.js';

export type { KiIconProps } from './generated/ki-icon.js';

/** Displays a registered glyph. Import its per-name glyph entry before mounting. */
export function KiIcon(props: KiIconProps): ReactElement | null {
  const { name, label, size, testID } = resolveKiIconProps(props);
  const theme = useComponentTheme('ki-icon');
  const inherited = use(GlyphPresentationContext);
  const geometry = getIcon(name);
  if (!geometry) return null;
  const { tokens } = theme;
  const sizes: Partial<Record<string, number>> = {
    sm: tokens['ki-icon-size-sm'],
    md: tokens['ki-icon-size-md'],
    lg: tokens['ki-icon-size-lg'],
    inherit: tokens['ki-typography-size-body'],
  };
  const extent = inherited?.size ?? sizes[size] ?? tokens['ki-typography-size-body'];
  const ink = inherited?.color ?? tokens['ki-text-high-em'];
  const accessibleLabel = iconAccessibilityLabel(label);
  const hasLabel = !!accessibleLabel;
  return (
    <SvgXml
      {...(testID === undefined ? undefined : { testID: testID })}
      xml={`<svg viewBox="0 0 24 24">${geometry}</svg>`}
      accessible={hasLabel}
      {...(hasLabel && { accessibilityRole: 'image', accessibilityLabel: accessibleLabel })}
      accessibilityElementsHidden={!hasLabel}
      importantForAccessibility={hasLabel ? 'yes' : 'no-hide-descendants'}
      focusable={false}
      width={extent}
      height={extent}
      color={ink}
      stroke={ink}
      strokeWidth={tokens['ki-icon-stroke-width']}
      strokeLinecap="round"
      strokeLinejoin="round"
      fill="none"
    />
  );
}

(KiIcon as typeof KiIcon & { [iconAccessibilityMarker]?: boolean })[iconAccessibilityMarker] = true;
