import type { ReactElement } from 'react';
import { Platform, Text, View } from 'react-native';

import type { NativeTokens } from './generated/theme-types.js';
import { useComponentTheme } from './theme-context.js';

/**
 * The heading of a group of options. It is a header, not a row: it takes no
 * press, focus or selection, and the rows under it keep their own names.
 */
export function OptionGroupHeading({ label }: { readonly label: string }): ReactElement {
  // The group's own tokens are optional: a select without groups needs no
  // extra theme group, and a theme that loads it restyles the heading.
  const theme = useComponentTheme();
  const { direction, boldText, typography } = theme;
  const tokens: Partial<NativeTokens> & Pick<NativeTokens, 'ki-layout-spacing-sm'> = theme.tokens;
  const caption = typography['caption-1'];
  return (
    <View
      accessibilityRole="header"
      accessibilityLabel={label}
      accessible={Platform.OS !== 'android'}
      focusable={false}
      importantForAccessibility="yes"
      style={{
        direction,
        paddingStart: tokens['ki-layout-spacing-sm'],
        paddingEnd: tokens['ki-layout-spacing-sm'],
        paddingTop:
          tokens['ki-option-group-label-padding-block'] ?? tokens['ki-layout-spacing-sm'] / 2,
        paddingBottom:
          tokens['ki-option-group-label-padding-block'] ?? tokens['ki-layout-spacing-sm'] / 2,
      }}
    >
      <Text
        style={{
          color: tokens['ki-option-group-label-fg'] ?? tokens['ki-text-med-em'],
          fontFamily: tokens['ki-typography-family-base'],
          fontSize: tokens['ki-option-group-label-font-size'] ?? caption.fontSize,
          lineHeight: tokens['ki-option-group-label-line-height'] ?? caption.lineHeight,
          fontWeight: boldText
            ? tokens['ki-typography-weight-body-bold']
            : (tokens['ki-option-group-label-font-weight'] ?? caption.fontWeight),
        }}
      >
        {label}
      </Text>
    </View>
  );
}
