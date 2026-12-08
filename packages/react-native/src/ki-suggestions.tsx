import { completeSuggestionSelection } from '#kimen-shared/ki-suggestions-behavior';
import type { ReactElement } from 'react';
import { Text, View } from 'react-native';

import { SuggestionContext } from './ai-suggestion-group.js';
import { resolveKiSuggestionsProps } from './generated/ki-suggestions.js';
import type { KiSuggestionsProps } from './generated/ki-suggestions.js';
import { useComponentTheme } from './theme-context.js';

export type { KiSuggestionsProps, KiSuggestionsComposer } from './generated/ki-suggestions.js';

export function KiSuggestions(props: KiSuggestionsProps): ReactElement {
  const resolved = resolveKiSuggestionsProps(props);
  const { direction, tokens, typography } = useComponentTheme('ki-suggestions');

  function select(text: string) {
    const cancelled = resolved.onKiSelect?.({ text }) === false;
    completeSuggestionSelection(resolved.composer, resolved.mode, text, cancelled);
  }

  return (
    <SuggestionContext.Provider value={{ variant: resolved.variant, select }}>
      <View testID={resolved.testID} style={{ direction, gap: tokens['ki-suggestions-gap'] }}>
        <Text
          accessibilityRole="header"
          style={{ ...typography['body-1'], color: tokens['ki-text-high-em'] }}
        >
          {resolved.label}
        </Text>
        <View
          accessibilityRole="list"
          accessibilityLabel={resolved.label}
          style={{
            direction,
            flexDirection: 'row',
            flexWrap: 'wrap',
            gap: tokens['ki-suggestions-gap'],
          }}
        >
          {resolved.children}
        </View>
      </View>
    </SuggestionContext.Provider>
  );
}
