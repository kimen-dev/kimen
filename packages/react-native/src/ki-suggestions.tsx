import { completeSuggestionSelection } from '#kimen-shared/ki-suggestions-behavior';
import type { ReactElement } from 'react';
import { useState } from 'react';
import { Text, View, useWindowDimensions } from 'react-native';

import { SuggestionContext } from './ai-suggestion-group.js';
import { resolveKiSuggestionsProps } from './generated/ki-suggestions.js';
import type { KiSuggestionsProps } from './generated/ki-suggestions.js';
import { useComponentTheme } from './theme-context.js';

export type { KiSuggestionsProps, KiSuggestionsComposer } from './generated/ki-suggestions.js';

export function KiSuggestions(props: KiSuggestionsProps): ReactElement {
  const resolved = resolveKiSuggestionsProps(props);
  const { direction, tokens, typography, fontScale } = useComponentTheme('ki-suggestions');

  const window = useWindowDimensions();
  const [available, setAvailable] = useState<number>();
  const width = available ?? window.width;
  const gap = tokens['ki-suggestions-gap'];
  const half = (width - gap) / 2;
  // A track should leave room for a readable title at the effective text size.
  const readableTrack =
    8 * typography['body-1'].fontSize * fontScale + 2 * tokens['ki-suggestion-card-inset'];
  const cardWidth =
    half >= readableTrack ? Math.min(half, tokens['ki-suggestions-card-width']) : width;

  function select(text: string) {
    const cancelled = resolved.onKiSelect?.({ text }) === false;
    completeSuggestionSelection(resolved.composer, resolved.mode, text, cancelled);
  }

  return (
    <SuggestionContext.Provider value={{ variant: resolved.variant, select, cardWidth }}>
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
          onLayout={({ nativeEvent }) => {
            setAvailable(nativeEvent.layout.width);
          }}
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
