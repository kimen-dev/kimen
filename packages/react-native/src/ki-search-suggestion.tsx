import '#kimen-glyph/history';
import '#kimen-glyph/search';
import '#kimen-glyph/x';
import { highlightSegments } from '#kimen-shared/ki-search-text';
import { use, useRef, useState } from 'react';
import type { ReactElement } from 'react';
import { Pressable, Text, View } from 'react-native';

import { canonicalGenUiViews } from './genui-registry.js';
import { ChoiceRow } from './choice-row.js';
import { formPressed } from './form-contrast.js';
import { DecorativeGlyph } from './decorative-glyph.js';
import { resolveKiSearchSuggestionProps } from './generated/ki-search-suggestion.js';
import type { KiSearchSuggestionProps } from './generated/ki-search-suggestion.js';
import { inlineLabel } from './inline-label.js';
import { SearchSuggestionOwner } from './search-suggestion-context.js';
import { useComponentTheme } from './theme-context.js';
import { plainSlotText } from './overlay-text.js';

export type { KiSearchSuggestionProps } from './generated/ki-search-suggestion.js';

export function KiSearchSuggestion(props: KiSearchSuggestionProps): ReactElement | null {
  const options = resolveKiSearchSuggestionProps(props);
  const owner = use(SearchSuggestionOwner);
  const { tokens } = useComponentTheme();
  const [removed, setRemoved] = useState<string>();
  const acceptedRemoval = useRef<string>(null);
  const [focused, setFocused] = useState(false);
  const title = plainSlotText(options.children).trim();
  const value = options.value ?? title;
  const label = title || value;
  const captionName = inlineLabel(options.children).trim();
  const name = captionName || label;
  if (!owner || !label || (options.recent && value === removed)) return null;

  const surface = tokens[owner.fullscreen ? 'ki-search-modal-bg' : 'ki-search-view-bg'];
  const press =
    tokens[owner.fullscreen ? 'ki-search-modal-option-active-bg' : 'ki-search-option-active-bg'];

  function remove() {
    if (acceptedRemoval.current === value || !owner?.acceptRemoval(value)) return;
    acceptedRemoval.current = value;
    setRemoved(value);
  }

  return (
    <View testID={options.testID} style={{ flexDirection: 'row', alignItems: 'stretch' }}>
      <View style={{ flex: 1 }}>
        <ChoiceRow
          label={name}
          hideCaption={!captionName && Boolean(title)}
          description={options.description}
          surface={surface}
          pressedFill={press}
          onActivate={() => {
            owner.run(value);
          }}
          leading={
            <DecorativeGlyph
              name={options.recent ? 'history' : 'search'}
              size={tokens['ki-search-view-control-icon-size']}
              ink={tokens['ki-search-view-fg']}
              strokeWidth={tokens['ki-control-border-width']}
            />
          }
        >
          {owner.highlight && !options.recent
            ? highlightSegments(label, owner.query).map(({ text, match }, index) =>
                match ? (
                  <Text
                    key={index}
                    style={{ fontWeight: tokens['ki-typography-weight-body-bold'] }}
                  >
                    {text}
                  </Text>
                ) : (
                  text
                ),
              )
            : label}
        </ChoiceRow>
      </View>
      {options.recent && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={owner.removeLabel.replaceAll('{value}', () => name)}
          onPress={remove}
          onAccessibilityTap={remove}
          onFocus={() => {
            setFocused(true);
          }}
          onBlur={() => {
            setFocused(false);
          }}
          style={({ pressed }) => ({
            minWidth: tokens['ki-control-size-touch'],
            minHeight: tokens['ki-control-size-touch'],
            justifyContent: 'center',
            alignItems: 'center',
            borderRadius: tokens['ki-search-view-control-radius'],
            backgroundColor: pressed
              ? formPressed(tokens, tokens['ki-surface-transparent'], press, surface)
              : undefined,
            outlineColor: focused ? tokens['ki-focus-ring-color'] : undefined,
            outlineWidth: focused ? tokens['ki-focus-ring-width'] : undefined,
            outlineOffset: focused ? tokens['ki-focus-ring-offset'] : undefined,
          })}
        >
          <DecorativeGlyph
            name="x"
            size={tokens['ki-search-view-control-icon-size']}
            ink={tokens['ki-search-view-fg']}
            strokeWidth={tokens['ki-control-border-width']}
          />
        </Pressable>
      )}
    </View>
  );
}

canonicalGenUiViews.set(KiSearchSuggestion, 'ki-search-suggestion');
