import { getCardAction } from '#kimen-shared/card-interaction';
import { isValidElement, useState } from 'react';
import type { ReactElement, ReactNode } from 'react';
import { Pressable, View } from 'react-native';
import type { TextStyle } from 'react-native';

import { ContentFocus } from './content-focus.js';
import { feedbackText } from './feedback-announcement.js';
import { resolveKiCardProps } from './generated/ki-card.js';
import type { KiCardProps } from './generated/ki-card.js';
import { KiLink } from './ki-link.js';
import { navigateNative } from './navigation.js';
import { OverlayContent } from './overlay-content.js';
import { overlayTextRuns } from './overlay-text.js';
import { useComponentTheme, useThemeContext } from './theme-context.js';

export type { KiCardProps } from './generated/ki-card.js';

/** Composes a themed panel with an optional, separately accessible primary action. */
export function KiCard(props: KiCardProps): ReactElement {
  const {
    accessibilityLabel,
    children,
    footer,
    header,
    href,
    interactive,
    media,
    onKiActivate,
    variant,
  } = resolveKiCardProps(props);
  const { tokens, direction, boldText } = useComponentTheme('ki-card');
  const { route } = useThemeContext();
  const [focused, setFocused] = useState(false);
  const [pressed, setPressed] = useState(false);
  const authored = isValidElement(header) && header.type === KiLink;
  const name = [accessibilityLabel?.trim(), feedbackText(header), feedbackText(children)].find(
    Boolean,
  );
  const action = getCardAction(href, interactive, !authored && Boolean(name));
  const style =
    variant === 'elevated' || variant === 'filled' || variant === 'outlined'
      ? (`${variant}-` as const)
      : '';
  const outlined = variant === 'outlined';
  const zero = tokens['ki-layout-spacing-zero'];
  const density = tokens['ki-density-space-scale'];
  const radius = tokens['ki-card-radius'];
  const active = Boolean(action && pressed);
  const target = tokens['ki-layout-touch-target'];
  const restBorder = tokens[outlined ? 'ki-card-outlined-border' : 'ki-card-border-color'];
  const restBorderWidth =
    tokens[outlined ? 'ki-card-outlined-border-width' : 'ki-card-border-width'];
  const bodyText = {
    color: tokens[`ki-card-${style}fg`],
    fontFamily: tokens['ki-typography-family-body'],
    fontSize: tokens['ki-typography-size-body'],
    fontWeight: boldText ? tokens['ki-typography-weight-body-bold'] : undefined,
  };
  const titleText = {
    ...bodyText,
    fontFamily: tokens['ki-card-title-family'],
    fontSize: tokens['ki-typography-size-title-1'],
    lineHeight: tokens['ki-typography-line-height-title-1'],
  };

  function activate(): void {
    if (action?.role === 'link') navigateNative(action.href, route);
    if (action?.role === 'button') onKiActivate?.();
  }

  function region(
    content: ReactNode,
    padding: number,
    textStyle: TextStyle,
    repeatedTitle = false,
  ) {
    const runs = overlayTextRuns(content);
    if (!runs.some((entry) => typeof entry !== 'string' || entry.trim())) return undefined;
    const plain = runs.every((entry) => typeof entry === 'string');
    return (
      <View
        pointerEvents={action && plain ? 'none' : 'box-none'}
        accessibilityElementsHidden={repeatedTitle && plain}
        importantForAccessibility={repeatedTitle && plain ? 'no-hide-descendants' : 'auto'}
        style={{ paddingInline: padding * density }}
      >
        <OverlayContent style={textStyle}>{content}</OverlayContent>
      </View>
    );
  }

  return (
    <View
      accessible={false}
      focusable={false}
      style={{
        direction,
        backgroundColor: active
          ? tokens['ki-surface-primary-low-em']
          : tokens[`ki-card-${style}bg`],
        borderRadius: radius,
        borderColor: active ? tokens['ki-text-high-em'] : restBorder,
        borderWidth: restBorderWidth,
        boxShadow:
          variant === 'elevated'
            ? tokens['ki-card-elevated-shadow']
            : style
              ? undefined
              : tokens['ki-card-elevation'],
        paddingBlock: tokens['ki-card-padding-block'] * density,
        gap: tokens['ki-card-gap'] * density,
        minWidth: action ? target : undefined,
        minHeight: action ? target : undefined,
      }}
    >
      {action && (
        <Pressable
          accessible
          accessibilityRole={action.role}
          accessibilityLabel={name}
          focusable
          onPress={activate}
          onAccessibilityTap={activate}
          onFocus={() => {
            setFocused(true);
          }}
          onBlur={() => {
            setFocused(false);
          }}
          onPressIn={() => {
            setPressed(true);
          }}
          onPressOut={() => {
            setPressed(false);
          }}
          style={{
            position: 'absolute',
            top: zero,
            bottom: zero,
            start: zero,
            end: zero,
            minWidth: target,
            minHeight: target,
          }}
        />
      )}
      {region(media, tokens['ki-card-media-padding'], bodyText)}
      {region(header, tokens['ki-card-header-padding'], titleText, Boolean(action))}
      {region(children, tokens['ki-card-body-padding'], bodyText)}
      {region(footer, tokens['ki-card-footer-padding'], bodyText)}
      {action && focused && <ContentFocus radius={radius} />}
    </View>
  );
}
