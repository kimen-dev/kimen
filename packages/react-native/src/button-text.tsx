import type { ReactNode } from 'react';
import { Text } from 'react-native';
import type { TextProps } from 'react-native';
import type { controlSize } from './control.js';
import type { useComponentTheme } from './theme-context.js';

export function buttonText(
  { tokens, boldText }: ReturnType<typeof useComponentTheme>,
  size: ReturnType<typeof controlSize>,
  ink: string,
  children: ReactNode,
  onTextLayout?: TextProps['onTextLayout'],
) {
  return (
    <Text
      onTextLayout={onTextLayout}
      style={{
        fontFamily: tokens['ki-button-font-family'],
        fontSize: tokens[`ki-button-${size}-font-size`],
        fontWeight: boldText
          ? tokens['ki-typography-weight-body-bold']
          : tokens['ki-button-font-weight'],
        lineHeight: tokens[`ki-button-${size}-line-height`],
        color: ink,
        flexShrink: 1,
      }}
    >
      {children}
    </Text>
  );
}
