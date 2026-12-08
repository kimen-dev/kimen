import { getCardAction } from '#kimen-shared/card-interaction';
import { useState } from 'react';
import type { ReactElement, ReactNode } from 'react';
import { Pressable, Text, View } from 'react-native';
import type { TextStyle } from 'react-native';

import { readAccessibleContent } from './accessible-name.js';
import { countAuthoredControls } from './authored-interaction.js';
import { useNativeFocus } from './native-focus.js';
import { ContentFocus } from './content-focus.js';
import { resolveKiCardProps } from './generated/ki-card.js';
import type { KiCardProps } from './generated/ki-card.js';
import { resolveAccessibleName } from './inline-label.js';
import { isNativeLink } from './native-link-type.js';
import { navigateNative } from './navigation.js';
import { OverlayContent } from './overlay-content.js';
import { overlayTextRuns } from './overlay-text.js';
import { useComponentTheme, useThemeContext } from './theme-context.js';

export type { KiCardProps } from './generated/ki-card.js';

function cardCaption(content: ReactNode): string {
  return readAccessibleContent(content, { exclude: ({ type }) => type !== Text });
}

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
    testID,
  } = resolveKiCardProps(props);
  const { tokens, direction, boldText } = useComponentTheme('ki-card');
  const { route } = useThemeContext();
  const { focused, focusEvents } = useNativeFocus();
  const [pressed, setPressed] = useState(false);
  const authored = isNativeLink(header) && header.props.href !== undefined;
  const name =
    resolveAccessibleName({ accessibilityLabel, text: cardCaption(header) }) ??
    resolveAccessibleName({ text: cardCaption(children) });
  const action = authored
    ? { role: 'link' as const, href: header.props.href ?? '' }
    : getCardAction(href, interactive, Boolean(name));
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
    if (action?.role === 'link') {
      navigateNative(action.href, route);
      if (authored) header.props.onClick?.();
    }
    if (action?.role === 'button') onKiActivate?.();
  }

  const pressHandlers = {
    onPress: activate,
    onPressIn: () => {
      setPressed(true);
    },
    onPressOut: () => {
      setPressed(false);
    },
  };
  function region(
    content: ReactNode,
    padding: number,
    textStyle: TextStyle,
    repeatedTitle = false,
  ) {
    const runs = overlayTextRuns(content);
    if (!runs.some((entry) => typeof entry !== 'string' || entry.trim())) return undefined;
    const hideTitle = repeatedTitle && countAuthoredControls(content) === 0;
    return (
      <View
        accessibilityElementsHidden={hideTitle}
        importantForAccessibility={hideTitle ? 'no-hide-descendants' : 'auto'}
        style={{ paddingInline: padding * density }}
      >
        <OverlayContent style={textStyle}>{content}</OverlayContent>
      </View>
    );
  }

  return (
    // Pressability requests the responder on bubbling. Descendant controls get
    // first refusal, while passive content falls through to the card action.
    <Pressable
      testID={testID}
      accessible={false}
      focusable={false}
      disabled={!action}
      {...pressHandlers}
      style={{
        direction,
        backgroundColor: tokens[`ki-card-${style}bg`],
        borderRadius: radius,
        borderColor: restBorder,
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
      {active && (
        <View
          pointerEvents="none"
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          style={{
            position: 'absolute',
            top: zero,
            bottom: zero,
            start: zero,
            end: zero,
            borderRadius: radius,
            backgroundColor: tokens['ki-surface-pressed-overlay-inverse'],
            borderColor: tokens['ki-text-high-em'],
            borderWidth: tokens['ki-focus-ring-width'],
          }}
        />
      )}
      {action && !authored && (
        <Pressable
          accessible
          accessibilityRole={action.role}
          accessibilityLabel={name}
          focusable
          onAccessibilityTap={activate}
          {...focusEvents}
          {...pressHandlers}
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
    </Pressable>
  );
}
