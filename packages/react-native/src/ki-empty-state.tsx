import { getIcon } from '#kimen-shared/icon-registry';
import type { ReactElement } from 'react';
import { Platform, Text, View } from 'react-native';

import { DecorativeGlyph } from './decorative-glyph.js';
import { useFeedbackAnnouncement } from './feedback-announcement.js';
import { useFeedbackMessage } from './feedback-message.js';
import { resolveKiEmptyStateProps } from './generated/ki-empty-state.js';
import type { KiEmptyStateProps } from './generated/ki-empty-state.js';
import { OverlayContent } from './overlay-content.js';
import { overlayTextRuns } from './overlay-text.js';
import { useComponentTheme } from './theme-context.js';

export type { KiEmptyStateProps } from './generated/ki-empty-state.js';

/** Explains an empty screen or region and presents the app's next actions. */
export function KiEmptyState(props: KiEmptyStateProps): ReactElement {
  const { actions, announce, children, heading, iconName, media, size, surface, tone, testID } =
    resolveKiEmptyStateProps(props);
  const card = surface === 'card';
  const { boldText, direction, tokens } = useComponentTheme(
    'ki-empty-state',
    ...(card ? (['ki-card'] as const) : []),
  );
  const title = heading.trim();
  const compact = size === 'sm' ? '-sm' : '';
  const gap = tokens[`ki-empty-state-gap${compact}`];
  const tileSize = tokens[`ki-empty-state-tile-size${compact}`];
  const palette = ['primary', 'primary-light', 'info', 'success', 'warning', 'danger'].includes(
    tone,
  )
    ? tone
    : 'neutral';
  const icon = iconName && getIcon(iconName) ? iconName : undefined;
  const hasMedia = overlayTextRuns(media).length > 0;
  const hasActions = overlayTextRuns(actions).length > 0;
  const hasDescription = overlayTextRuns(children).length > 0;
  const android = Platform.OS === 'android';
  const descriptionStyle = {
    color: tokens['ki-empty-state-description-fg'],
    backgroundColor: tokens['ki-empty-state-description-bg'],
    fontFamily: tokens['ki-typography-family-body'],
    fontSize: tokens['ki-empty-state-description-size'],
    lineHeight: tokens['ki-empty-state-description-line-height'],
    textAlign: 'center' as const,
    fontWeight:
      tokens[boldText ? 'ki-typography-weight-body-bold' : 'ki-typography-weight-body-normal'],
  };

  const { message, bodyProps } = useFeedbackMessage(title, children, announce);
  useFeedbackAnnouncement(message ?? '', false, announce);

  return (
    <View
      testID={testID}
      style={{
        direction,
        alignItems: 'center',
        alignSelf: 'stretch',
        maxWidth: tokens['ki-empty-state-max-width'],
        gap,
        paddingBlock: card
          ? tokens['ki-card-padding-block'] * tokens['ki-density-space-scale']
          : tokens['ki-empty-state-padding'],
        paddingInline: card
          ? tokens['ki-card-body-padding'] * tokens['ki-density-space-scale']
          : tokens['ki-empty-state-padding'],
        borderRadius: card ? tokens['ki-card-radius'] : undefined,
        borderWidth: card ? tokens['ki-card-border-width'] : undefined,
        borderColor: card ? tokens['ki-card-border-color'] : undefined,
        backgroundColor: card ? tokens['ki-card-bg'] : tokens['ki-empty-state-bg'],
      }}
    >
      {(hasMedia || Boolean(icon)) && (
        <View
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          pointerEvents="none"
        >
          {hasMedia ? (
            <OverlayContent style={descriptionStyle}>{media}</OverlayContent>
          ) : (
            icon && (
              <View
                style={{
                  alignItems: 'center',
                  justifyContent: 'center',
                  width: tileSize,
                  height: tileSize,
                  backgroundColor: tokens[`ki-empty-state-tile-${palette}-bg`],
                  borderRadius: tokens[`ki-empty-state-tile-radius${compact}`],
                }}
              >
                <DecorativeGlyph
                  name={icon}
                  size={tileSize / 2}
                  strokeWidth={tokens['ki-glyph-stroke-width']}
                  ink={tokens[`ki-empty-state-tile-${palette}-fg`]}
                />
              </View>
            )
          )}
        </View>
      )}
      {!!title && (
        <Text
          accessible={!android}
          screenReaderFocusable={android}
          accessibilityRole="header"
          allowFontScaling
          style={{
            textAlign: 'center',
            color: tokens['ki-empty-state-fg'],
            fontFamily: tokens['ki-empty-state-heading-font-family'],
            fontSize: tokens[`ki-empty-state-heading-size${compact}`],
            lineHeight: tokens[`ki-empty-state-heading-line-height${compact}`],
            fontWeight: boldText
              ? tokens['ki-typography-weight-body-bold']
              : tokens['ki-empty-state-heading-weight'],
          }}
        >
          {title}
        </Text>
      )}
      {hasDescription && (
        <View {...bodyProps} style={{ alignSelf: 'stretch', alignItems: 'center', gap }}>
          <OverlayContent style={descriptionStyle}>{children}</OverlayContent>
        </View>
      )}
      {hasActions && (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap }}>
          <OverlayContent style={descriptionStyle}>{actions}</OverlayContent>
        </View>
      )}
    </View>
  );
}
