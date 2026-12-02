import externalLinkGlyph from '#kimen-glyph/external-link';

import { Children, Fragment, cloneElement, isValidElement, useState } from 'react';
import type { ReactElement, ReactNode } from 'react';
import { AccessibilityInfo, Platform, Pressable, Text, View } from 'react-native';
import type { TextProps, TextStyle } from 'react-native';

import { DecorativeGlyph } from './decorative-glyph.js';
import { resolveKiLinkProps } from './generated/ki-link.js';
import type { KiLinkProps } from './generated/ki-link.js';
import { GlyphPresentationContext } from './glyph-presentation.js';
import { navigateNative } from './navigation.js';
import { useComponentTheme, useThemeContext } from './theme-context.js';

export type { KiLinkProps } from './generated/ki-link.js';

const defaultExternalLabel = resolveKiLinkProps({}).externalLabel;

// Android Fabric dispatches a span click to the Text that owns its fragment.
function bindInlineFragments(children: ReactNode, activate: () => void): ReactNode {
  return Children.map(children, (child) => {
    if (!isValidElement<TextProps>(child)) return child;
    if (child.type === Fragment) {
      return cloneElement(child, { children: bindInlineFragments(child.props.children, activate) });
    }
    if (child.type !== Text) return child;
    return cloneElement(child, {
      children: bindInlineFragments(child.props.children, activate),
      onPress: activate,
    });
  });
}

/** Navigates an inline or standalone link through native Linking or the app router. */
export function KiLink(props: KiLinkProps): ReactElement {
  const { children, end, external, externalLabel, href, inline, onClick, underline, variant } =
    resolveKiLinkProps(props);
  const { route } = useThemeContext();
  const { boldText, direction, tokens, fontScale } = useComponentTheme('ki-link');
  const [hovered, setHovered] = useState(false);
  const [hasHover, setHasHover] = useState(false);
  const [focused, setFocused] = useState(false);
  const active = href !== undefined;
  const neutral = variant === 'neutral';
  const rest = tokens[neutral ? 'ki-link-neutral-fg' : 'ki-link-fg'];
  const hover = tokens[neutral ? 'ki-link-neutral-hover-fg' : 'ki-link-hover-fg'];
  const ink = hovered && hover !== 'inherit' ? hover : rest;
  const background = tokens[neutral ? 'ki-link-neutral-bg' : 'ki-link-bg'];
  const hint = external && externalLabel !== defaultExternalLabel ? externalLabel : undefined;
  const nominalWeight = tokens['ki-link-font-weight'];
  const size = tokens['ki-typography-size-body'] * fontScale;
  const iconSize = tokens['ki-link-icon-size'].em * size;
  const iconGap = tokens['ki-link-icon-gap'].em * size;
  const target = Math.max(tokens['ki-density-target-min'], tokens['ki-control-size-touch']);

  function activate(): void {
    if (href === undefined) return;
    if (inline && hint && Platform.OS === 'ios') {
      AccessibilityInfo.announceForAccessibilityWithOptions(hint, { queue: true });
    }
    navigateNative(href, route);
    onClick?.();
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
    backgroundColor: background,
    fontWeight: boldText
      ? tokens['ki-typography-weight-body-bold']
      : typeof nominalWeight === 'number'
        ? nominalWeight
        : undefined,
    textDecorationLine:
      underline !== 'hover' || !hasHover || hovered || focused ? 'underline' : 'none',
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
          name={externalLinkGlyph}
          size={iconSize}
          ink={ink}
          strokeWidth={tokens['ki-glyph-stroke-width']}
        />
      )}
    </View>
  );

  if (inline || !active) {
    return (
      <Text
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
        {active && inline && Platform.OS === 'android'
          ? bindInlineFragments(children, activate)
          : children}
        {trailing}
      </Text>
    );
  }

  return (
    <Pressable
      accessible
      accessibilityRole="link"
      accessibilityHint={hint}
      focusable
      onPress={activate}
      onAccessibilityTap={activate}
      onHoverIn={enterHover}
      onHoverOut={leaveHover}
      onFocus={() => {
        setFocused(true);
      }}
      onBlur={() => {
        setFocused(false);
      }}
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
        backgroundColor: background,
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
