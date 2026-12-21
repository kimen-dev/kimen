import { Platform, Text, View } from 'react-native';

import type { OverlayOpenerRef } from './overlay-focus.js';
import { useThemeContext } from './theme-context.js';

interface DialogHeadingProps {
  entry: OverlayOpenerRef;
  heading: string;
  color: string;
  description?: string | undefined;
  fontFamily?: string | undefined;
  grow?: boolean;
  centered?: boolean;
  leadingBalance?: number | undefined;
}

export function DialogHeading({
  entry,
  heading,
  description,
  color,
  fontFamily,
  grow,
  centered,
  leadingBalance,
}: DialogHeadingProps) {
  const { tokens } = useThemeContext().value;
  return (
    <View
      ref={entry}
      accessible={Platform.OS !== 'android'}
      focusable={false}
      importantForAccessibility="yes"
      accessibilityRole="header"
      accessibilityLabel={heading}
      accessibilityHint={description}
      style={grow ? { flex: 1, paddingStart: leadingBalance } : undefined}
    >
      <Text
        style={{
          color,
          textAlign: centered ? 'center' : undefined,
          fontFamily: fontFamily ?? tokens['ki-dialog-heading-font-family'],
          fontSize: tokens['ki-dialog-heading-font-size'],
          fontWeight: tokens['ki-dialog-heading-font-weight'],
          lineHeight: tokens['ki-dialog-heading-line-height'],
          letterSpacing: tokens['ki-dialog-heading-letter-spacing'],
        }}
      >
        {heading}
      </Text>
    </View>
  );
}
