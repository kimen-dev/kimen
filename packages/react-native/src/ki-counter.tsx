import { formatCount } from '#kimen-shared/ki-counter-count';
import type { ReactElement } from 'react';
import { Text, View } from 'react-native';

import { resolveKiCounterProps } from './generated/ki-counter.js';
import type { KiCounterProps } from './generated/ki-counter.js';
import { separatorPaint } from './separator-paint.js';
import { useComponentTheme } from './theme-context.js';

export type { KiCounterProps } from './generated/ki-counter.js';

/** Draws a decorative count or presence dot. Give its meaning to the host. */
export function KiCounter(props: KiCounterProps): ReactElement | null {
  const { dot, max, tone, value } = resolveKiCounterProps(props);
  const { tokens, boldText } = useComponentTheme('ki-counter');
  const count = dot ? undefined : formatCount(value, max);
  if (!dot && count === undefined) return null;
  const appearance =
    ['neutral', 'primary', 'success'].includes(tone) && tone !== 'danger'
      ? (`${tone}-` as const)
      : '';
  const size = tokens[dot ? 'ki-counter-dot-size' : 'ki-counter-size'];
  const zero = tokens['ki-layout-spacing-zero'];
  const padding = dot ? undefined : tokens['ki-counter-padding-inline'];
  const radius = tokens['ki-counter-radius'];
  const separator = separatorPaint(
    zero,
    radius,
    tokens['ki-counter-ring-width'],
    tokens['ki-counter-ring'],
  );

  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      focusable={false}
      pointerEvents="none"
      style={{
        alignSelf: 'flex-start',
        alignItems: 'center',
        justifyContent: 'center',
        minWidth: size,
        minHeight: size,
        paddingStart: padding,
        paddingEnd: padding,
        borderRadius: radius,
        backgroundColor: tokens[`ki-counter-${appearance}bg`],
        boxShadow: separator.boxShadow,
      }}
    >
      {separator.border && <View pointerEvents="none" style={separator.border} />}
      {count !== undefined && (
        <Text
          allowFontScaling
          style={{
            color: tokens[`ki-counter-${appearance}fg`],
            fontFamily: tokens['ki-counter-font-family'],
            fontSize: tokens['ki-counter-font-size'],
            fontWeight: boldText
              ? tokens['ki-typography-weight-body-bold']
              : tokens['ki-counter-font-weight'],
          }}
        >
          {count}
        </Text>
      )}
    </View>
  );
}
