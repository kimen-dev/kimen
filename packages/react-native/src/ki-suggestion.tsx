import { normalizeSuggestionTitle } from '#kimen-shared/ki-suggestion-title';
import { use } from 'react';
import type { ReactElement } from 'react';
import { Text } from 'react-native';

import { plainText } from './ai-content.js';
import { DisclosureAction } from './ai-disclosure.js';
import { SuggestionContext } from './ai-suggestion-group.js';
import { resolveKiSuggestionProps } from './generated/ki-suggestion.js';
import type { KiSuggestionProps } from './generated/ki-suggestion.js';
import { useComponentTheme } from './theme-context.js';

export type { KiSuggestionProps } from './generated/ki-suggestion.js';

export function KiSuggestion(props: KiSuggestionProps): ReactElement | null {
  const resolved = resolveKiSuggestionProps(props);
  const { variant, select } = use(SuggestionContext);
  const { tokens, reducedMotion } = useComponentTheme('ki-suggestion');
  const title = normalizeSuggestionTitle(plainText(resolved.children));
  if (!title) return null;
  const description = normalizeSuggestionTitle(resolved.description ?? '');
  const card = variant === 'cards';
  const scale = tokens['ki-suggestion-pressed-scale'];
  const inset = card ? tokens['ki-suggestion-card-inset'] : tokens['ki-suggestion-inset'];
  const touch = tokens['ki-control-size-touch'];

  return (
    <DisclosureAction
      label={title}
      hint={description === '' ? undefined : description}
      onActivate={() => select?.(title)}
      style={{
        alignItems: card ? 'flex-start' : 'center',
        borderColor: card ? tokens['ki-suggestion-card-border'] : tokens['ki-suggestion-border'],
        borderRadius: card ? tokens['ki-suggestion-card-radius'] : tokens['ki-suggestion-radius'],
        borderWidth: tokens['ki-suggestion-border-width'],
        gap: card ? tokens['ki-suggestion-card-gap'] : undefined,
        flexBasis: card ? tokens['ki-suggestions-card-width'] : undefined,
        flexShrink: 1,
        minHeight: Math.max(touch, tokens['ki-suggestion-height']),
        paddingHorizontal: inset,
        paddingVertical: tokens['ki-layout-spacing-xxs'],
      }}
      paint={(pressed) => ({
        backgroundColor: card
          ? tokens[pressed ? 'ki-suggestion-card-pressed-bg' : 'ki-suggestion-card-bg']
          : tokens[pressed ? 'ki-suggestion-pressed-bg' : 'ki-suggestion-bg'],
        transform: pressed && !reducedMotion && scale !== null ? [{ scale }] : undefined,
      })}
    >
      {(pressed) => (
        <>
          <Text
            style={{
              fontFamily: tokens['ki-suggestion-font-family'],
              fontSize: tokens['ki-suggestion-font-size'],
              lineHeight: tokens['ki-suggestion-line-height'],
              fontWeight: card
                ? tokens['ki-suggestion-card-weight']
                : tokens['ki-suggestion-weight'],
              color: card
                ? tokens[pressed ? 'ki-suggestion-card-pressed-fg' : 'ki-suggestion-card-fg']
                : tokens[pressed ? 'ki-suggestion-pressed-fg' : 'ki-suggestion-fg'],
            }}
          >
            {title}
          </Text>
          {card && description && (
            <Text
              style={{
                fontFamily: tokens['ki-suggestion-font-family'],
                fontSize: tokens['ki-suggestion-description-size'],
                lineHeight: tokens['ki-suggestion-description-line-height'],
                fontWeight: tokens['ki-suggestion-description-weight'],
                color:
                  tokens[
                    pressed
                      ? 'ki-suggestion-card-pressed-description-fg'
                      : 'ki-suggestion-card-description-fg'
                  ],
                backgroundColor:
                  tokens[
                    pressed
                      ? 'ki-suggestion-card-pressed-description-bg'
                      : 'ki-suggestion-card-description-bg'
                  ],
              }}
            >
              {description}
            </Text>
          )}
        </>
      )}
    </DisclosureAction>
  );
}
