import '#kimen-glyph/external-link';

import { cloneElement, isValidElement, useState } from 'react';
import type { ReactElement } from 'react';
import { AccessibilityInfo, Platform, Pressable, Text, View } from 'react-native';
import { useNativeFocus } from './native-focus.js';
import type { GestureResponderEvent, PressableProps, TextStyle } from 'react-native';

import { canonicalGenUiViews } from './genui-registry.js';
import { markInteractive } from './interactive-mark.js';
import { DecorativeGlyph } from './decorative-glyph.js';
import { formPressed } from './form-contrast.js';
import { resolveKiLinkProps } from './generated/ki-link.js';
import type { KiLinkProps } from './generated/ki-link.js';
import { GlyphPresentationContext } from './glyph-presentation.js';
import { allowsNavigation, navigateNative } from './navigation.js';
import { useComponentTheme, useThemeContext } from './theme-context.js';

export type { KiLinkProps } from './generated/ki-link.js';

const defaultExternalLabel = resolveKiLinkProps({}).externalLabel;

/** Navigates an inline or standalone link through native Linking or the app router. */
export function KiLink(props: KiLinkProps): ReactElement {
  const {
    children: content,
    end,
    external,
    externalLabel,
    href,
    inline,
    onClick,
    underline,
    variant,
    testID,
  } = resolveKiLinkProps(props);
  const { route } = useThemeContext();
  const { boldText, direction, tokens, typography, fontScale, reducedMotion } =
    useComponentTheme('ki-link');
  const [hovered, setHovered] = useState(false);
  const [hasHover, setHasHover] = useState(false);
  const [pressed, setPressed] = useState(false);
  const { focused, focusEvents } = useNativeFocus();
  const active = href !== undefined;
  const neutral = variant === 'neutral';
  const rest = tokens[neutral ? 'ki-link-neutral-fg' : 'ki-link-fg'];
  const hover = tokens[neutral ? 'ki-link-neutral-hover-fg' : 'ki-link-hover-fg'];
  const ink = (hovered || pressed) && hover !== 'inherit' ? hover : rest;
  const background = tokens[neutral ? 'ki-link-neutral-bg' : 'ki-link-bg'];
  const hint = external && externalLabel !== defaultExternalLabel ? externalLabel : undefined;
  const nominalWeight = tokens['ki-link-font-weight'];
  const size = tokens['ki-typography-size-body'] * fontScale;
  const iconSize = tokens['ki-link-icon-size'].em * size;
  const iconGap = tokens['ki-link-icon-gap'].em * size;
  const target = Math.max(tokens['ki-density-target-min'], tokens['ki-control-size-touch']);
  if (
    isValidElement<PressableProps>(content) &&
    (content.type === Pressable || content.type === Text) &&
    (content.props.role ?? content.props.accessibilityRole) === 'link' &&
    content.props.onPress
  ) {
    return content;
  }
  const authored = isValidElement<KiLinkProps>(content) && content.type === KiLink ? content : null;
  if (authored?.props.href?.trim()) {
    return inline ? cloneElement(authored, { inline: true }) : authored;
  }
  const children = authored ? authored.props.children : content;

  function activate(): void {
    if (href === undefined) return;
    if (allowsNavigation(onClick)) {
      const announceHandoff =
        inline && hint && Platform.OS === 'ios'
          ? () => {
              AccessibilityInfo.announceForAccessibilityWithOptions(hint, { queue: true });
            }
          : undefined;
      navigateNative(href, route, announceHandoff);
    }
    onClick?.();
  }

  // Android Fabric targets a span's owning Text. Catch descendant accessibility
  // clicks in the capture phase before Pressability discards the bubbled event.
  function activateFragment(event: GestureResponderEvent): void {
    if (event.currentTarget === event.target || 'pointerType' in event.nativeEvent) return;
    event.stopPropagation();
    activate();
  }

  function enterHover(): void {
    setHasHover(true);
    setHovered(true);
  }

  function leaveHover(): void {
    setHovered(false);
  }

  function resetHover(): void {
    setHasHover(false);
    setHovered(false);
  }

  const textStyle: TextStyle = {
    color: ink,
    backgroundColor: inline || !active ? background : undefined,
    fontWeight: boldText
      ? tokens['ki-typography-weight-body-bold']
      : typeof nominalWeight === 'number'
        ? nominalWeight
        : inline
          ? undefined
          : typography['body-1'].fontWeight,
    textDecorationLine:
      underline !== 'hover' || !hasHover || hovered || focused || pressed ? 'underline' : 'none',
    ...(!inline && {
      fontSize: tokens['ki-typography-size-body'],
      lineHeight: tokens['ki-typography-line-height-body-1'],
      fontFamily: tokens['ki-link-font-family'],
    }),
  };
  const trailing = (end != null || external) && (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      pointerEvents="none"
      style={{
        direction,
        flexDirection: 'row',
        alignItems: 'center',
        marginStart: iconGap,
        gap: iconGap,
      }}
    >
      <GlyphPresentationContext.Provider value={{ size: iconSize, color: ink }}>
        {end}
      </GlyphPresentationContext.Provider>
      {external && (
        <DecorativeGlyph
          name="external-link"
          size={iconSize}
          ink={ink}
          strokeWidth={tokens['ki-glyph-stroke-width']}
        />
      )}
    </View>
  );

  if (inline || !active) {
    const fragmentEvents =
      inline && active && Platform.OS === 'android' ? { onClickCapture: activateFragment } : {};
    return (
      <Text
        testID={testID}
        {...fragmentEvents}
        accessible={active || undefined}
        accessibilityRole={active ? 'link' : undefined}
        onPress={active ? activate : undefined}
        onPressIn={active ? resetHover : undefined}
        onPointerEnter={(event) => {
          if (event.nativeEvent.pointerType !== 'touch') enterHover();
        }}
        onPointerLeave={leaveHover}
        allowFontScaling
        style={textStyle}
      >
        {children}
        {trailing}
      </Text>
    );
  }

  return (
    <Pressable
      testID={testID}
      accessible
      accessibilityRole="link"
      accessibilityHint={hint}
      focusable
      onPress={activate}
      onAccessibilityTap={activate}
      onPressIn={() => {
        setPressed(true);
      }}
      onPressOut={() => {
        setPressed(false);
      }}
      onHoverIn={enterHover}
      onHoverOut={leaveHover}
      {...focusEvents}
      onPointerDown={(event) => {
        if (event.nativeEvent.pointerType === 'touch') resetHover();
      }}
      style={{
        direction,
        alignSelf: 'flex-start',
        alignItems: 'center',
        flexDirection: 'row',
        flexShrink: 1,
        minWidth: target,
        minHeight: target,
        backgroundColor: pressed
          ? formPressed(tokens, background, background, tokens['ki-surface-s0'])
          : background,
        transform:
          pressed && !reducedMotion ? [{ scale: tokens['ki-motion-scale-pressed'] }] : undefined,
        borderRadius: tokens['ki-link-radius'],
        outlineColor: focused ? tokens['ki-focus-ring-color'] : undefined,
        outlineWidth: focused ? tokens['ki-focus-ring-width'] : undefined,
        outlineOffset: focused ? tokens['ki-focus-ring-offset'] : undefined,
        outlineStyle: focused ? 'solid' : undefined,
      }}
    >
      <Text
        allowFontScaling
        style={[textStyle, { flexShrink: 1, fontFamily: tokens['ki-link-font-family'] }]}
      >
        {children}
      </Text>
      {trailing}
    </Pressable>
  );
}

markInteractive(KiLink);

canonicalGenUiViews.set(KiLink, 'ki-link');
