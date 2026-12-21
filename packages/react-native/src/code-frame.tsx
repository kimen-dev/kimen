import type { tokenizeCode } from '#kimen-shared/ki-code-block-behavior';
import { Text } from 'react-native';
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

export function CodeRuns({
  runs,
  tokens,
}: {
  runs: ReturnType<typeof tokenizeCode>[number];
  tokens: NativeTokens;
}) {
  const keywordWeight = tokens['ki-code-keyword-weight'];
  return runs.length === 0
    ? '\n'
    : runs.map(({ text, kind }, index) =>
        kind ? (
          <Text
            key={index}
            style={{
              color: tokens[`ki-code-${kind}`],
              fontStyle: kind === 'comment' ? 'italic' : undefined,
              fontWeight:
                kind === 'keyword' && keywordWeight !== 'inherit' ? keywordWeight : undefined,
            }}
          >
            {text}
          </Text>
        ) : (
          text
        ),
      );
}
