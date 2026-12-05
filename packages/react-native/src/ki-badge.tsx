import type { ReactElement } from 'react';
import { Text, View } from 'react-native';

import { resolveKiBadgeProps } from './generated/ki-badge.js';
import type { KiBadgeProps } from './generated/ki-badge.js';
import { nativeCaption } from './inline-label.js';
import { useComponentTheme } from './theme-context.js';

export type { KiBadgeProps } from './generated/ki-badge.js';

/** Displays a short text status in a themed pill. */
export function KiBadge(props: KiBadgeProps): ReactElement {
  const { children, size, tone } = resolveKiBadgeProps(props);
  const { boldText, direction, tokens } = useComponentTheme('ki-badge');
  const appearance = ['danger', 'info', 'success', 'warning'].includes(tone) ? tone : 'neutral';
  const step = size === 'xs' || size === 'sm' ? size : 'md';
  const hasContent = children != null && typeof children !== 'boolean' && children !== '';
  const padding = tokens[`ki-badge-${step}-padding-inline`];
  return (
    <View
      focusable={false}
      style={{
        direction,
        alignSelf: 'flex-start',
        flexShrink: 1,
        justifyContent: 'center',
        minHeight: tokens[`ki-badge-${step}-height`],
        paddingStart: padding,
        paddingEnd: padding,
        borderRadius: tokens[`ki-badge-${step}-radius`],
        borderWidth:
          tokens[
            appearance === 'neutral' ? 'ki-badge-neutral-border-width' : 'ki-badge-border-width'
          ],
        borderColor: tokens[`ki-badge-${appearance}-border`],
        borderBottomColor:
          appearance === 'neutral'
            ? tokens['ki-outline-secondary-button-bottom']
            : tokens[`ki-badge-${appearance}-border`],
        boxShadow: tokens['ki-effect-component-secondary-default-shadow'],
        backgroundColor: tokens[`ki-badge-${appearance}-bg`],
      }}
    >
      {hasContent && (
        <Text
          allowFontScaling
          style={{
            color: tokens[`ki-badge-${appearance}-fg`],
            fontFamily: tokens['ki-badge-font-family'],
            fontSize: tokens[`ki-badge-${step}-font-size`],
            fontWeight: boldText
              ? tokens['ki-typography-weight-body-bold']
              : tokens['ki-badge-font-weight'],
            lineHeight: tokens[`ki-badge-${step}-line-height`],
          }}
        >
          {children}
        </Text>
      )}
    </View>
  );
}

(KiBadge as unknown as Record<symbol, boolean>)[nativeCaption] = true;
