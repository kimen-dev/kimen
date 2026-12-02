import { getCardAction } from '#kimen-shared/card-interaction';
import { Fragment, cloneElement, isValidElement, useState } from 'react';
import type { ReactElement, ReactNode } from 'react';
import { Pressable, View } from 'react-native';
import type { TextStyle, ViewProps } from 'react-native';

import { countAuthoredControls, isAuthoredControl } from './authored-interaction.js';
import { ContentFocus } from './content-focus.js';
import { feedbackText } from './feedback-announcement.js';
import { resolveKiCardProps } from './generated/ki-card.js';
import type { KiCardProps } from './generated/ki-card.js';
import { KiLink } from './ki-link.js';
import type { KiLinkProps } from './ki-link.js';
import { navigateNative } from './navigation.js';
import { OverlayContent } from './overlay-content.js';
import { overlayTextRuns } from './overlay-text.js';
import { useComponentTheme, useThemeContext } from './theme-context.js';

export type { KiCardProps } from './generated/ki-card.js';

function hitThroughContent(content: ReactNode, style: TextStyle): ReactNode {
  return overlayTextRuns(content).map((run, index) => {
    if (typeof run === 'string') {
      return (
        <View key={index} pointerEvents="none">
          <OverlayContent style={style}>{run}</OverlayContent>
        </View>
      );
    }
    const { node, key } = run;
    if (!countAuthoredControls(node))
      return (
        <View key={key} pointerEvents="none">
          {node}
        </View>
      );
    if (isValidElement<ViewProps>(node) && node.type === View && !isAuthoredControl(node)) {
      return (
        <Fragment key={key}>
          {cloneElement(node, {
            pointerEvents: 'box-none',
            children: hitThroughContent(node.props.children, style),
          })}
        </Fragment>
      );
    }
    return <Fragment key={key}>{node}</Fragment>;
  });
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
  } = resolveKiCardProps(props);
  const { tokens, direction, boldText } = useComponentTheme('ki-card');
  const { route } = useThemeContext();
  const [focused, setFocused] = useState(false);
  const [pressed, setPressed] = useState(false);
  const authored =
    isValidElement<KiLinkProps>(header) &&
    header.type === KiLink &&
    header.props.href !== undefined;
  const name = [accessibilityLabel?.trim(), feedbackText(header), feedbackText(children)].find(
    Boolean,
  );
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

  function region(
    content: ReactNode,
    padding: number,
    textStyle: TextStyle,
    repeatedTitle = false,
  ) {
    const runs = overlayTextRuns(content);
    if (!runs.some((entry) => typeof entry !== 'string' || entry.trim())) return undefined;
    const plain = countAuthoredControls(content) === 0;
    return (
      <View
        pointerEvents={action && plain ? 'none' : 'box-none'}
        accessibilityElementsHidden={repeatedTitle && plain}
        importantForAccessibility={repeatedTitle && plain ? 'no-hide-descendants' : 'auto'}
        style={{ paddingInline: padding * density }}
      >
        {action && !plain ? (
          hitThroughContent(content, textStyle)
        ) : (
          <OverlayContent style={textStyle}>{content}</OverlayContent>
        )}
      </View>
    );
  }

  return (
    <View
      accessible={false}
      focusable={false}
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
      {action && (
        <Pressable
          accessible={!authored}
          accessibilityRole={authored ? undefined : action.role}
          accessibilityLabel={authored ? undefined : name}
          importantForAccessibility={authored ? 'no' : 'auto'}
          focusable={!authored}
          onPress={activate}
          onAccessibilityTap={authored ? undefined : activate}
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
