import '#kimen-glyph/circle-check';
import '#kimen-glyph/info';
import '#kimen-glyph/octagon-alert';
import '#kimen-glyph/triangle-alert';
import '#kimen-glyph/x';

import { defaultGlyphForTone, liveExposureForTone } from '#kimen-shared/ki-alert-tone';
import type { KiAlertTone } from '#kimen-shared/ki-alert-tone';
import { useLayoutEffect, useRef, useState } from 'react';
import { Platform, Text, View } from 'react-native';

import { feedbackText, useFeedbackAnnouncement } from './feedback-announcement.js';
import { FeedbackGlyph } from './feedback-glyph.js';
import type { KiAlertProps } from './generated/ki-alert.js';
import { resolveKiAlertProps } from './generated/ki-alert.js';
import { useLocalizer } from './locale-text.js';
import { OverlayAction, OverlayContent } from './overlay-content.js';
import { useComponentTheme } from './theme-context.js';

export type { KiAlertProps } from './generated/ki-alert.js';

export function KiAlert(props: KiAlertProps) {
  const {
    actions,
    children,
    dismissible,
    dismissLabel,
    dismissed: requested,
    heading,
    icon,
    layout,
    onDismissFocus,
    onKiDismiss,
    tone: requestedTone,
    testID,
  } = resolveKiAlertProps(props);
  const text = useLocalizer('ki-alert');
  const { direction, tokens } = useComponentTheme('ki-alert');
  const [dismissed, setDismissed] = useState(requested);
  const [previous, setPrevious] = useState(requested);
  const closePending = useRef(false);
  const focused = useRef(false);
  useLayoutEffect(() => {
    if (!dismissed) return;
    if (focused.current || (Platform.OS === 'ios' && closePending.current)) {
      focused.current = false;
      onDismissFocus?.();
    }
    if (closePending.current) {
      closePending.current = false;
      onKiDismiss?.(null);
    }
  }, [dismissed, onDismissFocus, onKiDismiss]);
  if (previous !== requested) {
    setPrevious(requested);
    setDismissed(requested);
  }
  const name = defaultGlyphForTone(requestedTone);
  const tone = name ? (requestedTone as KiAlertTone) : 'neutral';
  const role = liveExposureForTone(tone);
  const message = [heading?.trim(), feedbackText(children)].filter(Boolean).join(' ');
  useFeedbackAnnouncement(message, role === 'alert', !dismissed && Platform.OS === 'ios');
  if (dismissed) return null;
  const hasIcon = icon != null || name !== undefined;
  const stacked = layout === 'stacked';
  const ink = tokens[`ki-alert-${tone}-fg`];
  const padding = tokens['ki-alert-padding-inline'];
  const iconSize = tokens[stacked ? 'ki-alert-icon-size' : 'ki-alert-inline-icon-size'];
  const glyphSize =
    tokens[stacked ? 'ki-alert-icon-glyph-size' : 'ki-alert-inline-icon-glyph-size'];

  return (
    <View
      testID={testID}
      onFocusCapture={() => {
        focused.current = true;
      }}
      onBlurCapture={() => {
        focused.current = false;
      }}
      style={{
        direction,
        padding: tokens['ki-alert-shell-padding'],
        backgroundColor: tokens['ki-alert-shell-bg'],
        borderRadius: tokens['ki-alert-shell-radius'],
      }}
    >
      <View
        style={{
          paddingHorizontal: padding,
          paddingVertical: tokens['ki-alert-padding-block'],
          borderRadius: tokens['ki-alert-radius'],
          borderWidth: tokens['ki-alert-border-width'],
          backgroundColor: tokens[`ki-alert-${tone}-bg`],
          borderColor: tokens[`ki-alert-${tone}-border`],
          boxShadow: [...tokens['ki-alert-card-shadow']],
          gap: tokens['ki-alert-gap'],
        }}
      >
        <View
          style={{
            flexDirection: stacked ? 'column' : 'row',
            gap: tokens['ki-alert-icon-gap'],
            alignItems: 'flex-start',
          }}
        >
          {hasIcon && (
            <View
              accessible={false}
              accessibilityElementsHidden
              importantForAccessibility="no-hide-descendants"
              style={{
                width: iconSize,
                height: iconSize,
                borderRadius: tokens['ki-alert-icon-radius'],
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: tokens[`ki-alert-${tone}-icon-bg`],
              }}
            >
              <FeedbackGlyph
                name={name}
                size={glyphSize}
                color={tokens[`ki-alert-${tone}-icon-fg`]}
              >
                {icon}
              </FeedbackGlyph>
            </View>
          )}
          <View
            style={{
              flexDirection: 'row',
              flex: stacked ? undefined : 1,
              alignSelf: 'stretch',
              alignItems: 'flex-start',
            }}
          >
            <View
              accessible
              role={role}
              accessibilityLabel={message || undefined}
              accessibilityLiveRegion={role === 'alert' ? 'assertive' : 'polite'}
              style={{ flex: 1, gap: tokens['ki-alert-text-gap'] }}
            >
              {heading && (
                <Text
                  style={{
                    fontFamily: tokens['ki-alert-heading-font-family'],
                    fontSize: tokens['ki-alert-heading-font-size'],
                    fontWeight: tokens['ki-alert-heading-font-weight'],
                    color: ink,
                  }}
                >
                  {heading}
                </Text>
              )}
              <OverlayContent
                style={{
                  color: ink,
                  fontSize: tokens['ki-alert-font-size'],
                  fontWeight: tokens['ki-typography-weight-body-normal'],
                  lineHeight: tokens['ki-alert-message-line-height'],
                }}
              >
                {children}
              </OverlayContent>
            </View>
            {dismissible && (
              <OverlayAction
                label={text('dismissLabel', dismissLabel)}
                color={tokens['ki-alert-dismiss-rest-fg']}
                size={tokens['ki-alert-dismiss-size']}
                onPress={() => {
                  if (closePending.current) return;
                  closePending.current = true;
                  setDismissed(true);
                }}
              >
                <FeedbackGlyph
                  name="x"
                  size={tokens['ki-alert-dismiss-icon-size']}
                  color={tokens['ki-alert-dismiss-rest-fg']}
                />
              </OverlayAction>
            )}
          </View>
        </View>
        {actions != null && (
          <View
            style={{ flexDirection: 'row', flexWrap: 'wrap', gap: tokens['ki-alert-actions-gap'] }}
          >
            {actions}
          </View>
        )}
      </View>
    </View>
  );
}
