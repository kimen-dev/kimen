import type { ReactElement } from 'react';
import { Platform, Text, View } from 'react-native';

import { useComponentTheme } from './theme-context.js';

/**
 * The heading of a group of options. It is a header, not a row: it takes no
 * press, focus or selection, and the rows under it keep their own names.
 */
export function OptionGroupHeading({ label }: { readonly label: string }): ReactElement {
  const { tokens, direction, boldText } = useComponentTheme('ki-option-group');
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
        paddingTop: tokens['ki-option-group-label-padding-block'],
        paddingBottom: tokens['ki-option-group-label-padding-block'],
      }}
    >
      <Text
        style={{
          color: tokens['ki-option-group-label-fg'],
          fontFamily: tokens['ki-typography-family-base'],
          fontSize: tokens['ki-option-group-label-font-size'],
          lineHeight: tokens['ki-option-group-label-line-height'],
          fontWeight: boldText
            ? tokens['ki-typography-weight-body-bold']
            : tokens['ki-option-group-label-font-weight'],
        }}
      >
        {label}
      </Text>
    </View>
  );
}
