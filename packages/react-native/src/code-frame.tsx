import { useState } from 'react';
import type { ScrollViewProps, TextStyle } from 'react-native';

import type { NativeTokens } from './generated/theme-types.js';

export function codeTextStyle(tokens: NativeTokens): TextStyle {
  return {
    fontFamily: tokens['ki-code-font-family'],
    fontSize: tokens['ki-code-font-size'],
    lineHeight: tokens['ki-code-line-height'],
    color: tokens['ki-code-fg'],
  };
}

export function useCodeScroll(tokens: NativeTokens): ScrollViewProps {
  const [focused, setFocused] = useState(false);
  return {
    focusable: true,
    onFocus: () => {
      setFocused(true);
    },
    onBlur: () => {
      setFocused(false);
    },
    style: {
      direction: 'ltr',
      outlineColor: focused ? tokens['ki-code-focus-color'] : undefined,
      outlineWidth: focused ? tokens['ki-code-focus-width'] : undefined,
    },
  };
}
