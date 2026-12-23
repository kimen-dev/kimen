import { formatCount } from '#kimen-shared/ki-counter-count';
import { currentDestination } from '#kimen-shared/ki-mobile-nav-current';
import { use, useState } from 'react';
import { Pressable, View } from 'react-native';
import type { TextStyle } from 'react-native';

import { accessibleIconName } from './accessible-icon-name.js';
import { readAccessibleContent } from './accessible-name.js';
import { DecorativeGlyph } from './decorative-glyph.js';
import { resolveKiMobileNavItemProps } from './generated/ki-mobile-nav-item.js';
import { useLocalizer } from './locale-text.js';
import type { KiMobileNavItemProps } from './generated/ki-mobile-nav-item.js';
import { KiCounter } from './ki-counter.js';
import { MobileNavRoute } from './mobile-nav-context.js';
import { navigateNative } from './navigation.js';
import { OverlayContent } from './overlay-content.js';
import { useComponentTheme, useThemeContext } from './theme-context.js';

export type { KiMobileNavItemProps } from './generated/ki-mobile-nav-item.js';

export function KiMobileNavItem(props: KiMobileNavItemProps) {
  const {
    accessibilityLabel,
    children,
    count,
    countLabel,
    current,
    fallbackLabel,
    href,
    iconName,
    onDestinationSelect,
    testID,
  } = resolveKiMobileNavItemProps(props);
  const localized = useLocalizer('ki-mobile-nav-item');
  const { route } = useThemeContext();
  const onSelect = use(MobileNavRoute) ?? onDestinationSelect ?? route;
  const { theme, tokens } = useComponentTheme('ki-mobile-nav', 'ki-mobile-nav-item');
  const [focused, setFocused] = useState(false);
  const [hovered, setHovered] = useState(false);
  const active = currentDestination(current);
  const material = theme === 'material3';
  const indicator = active && material;
  const gap = tokens['ki-mobile-nav-item-gap'];
  const target = Math.max(
    tokens['ki-layout-touch-target'],
    tokens['ki-mobile-nav-item-target-min'] + (material ? 0 : tokens['ki-density-control-offset']),
    material ? tokens['ki-mobile-nav-indicator-inline-size'] : tokens['ki-layout-spacing-zero'],
  );
  const ink = tokens[active ? 'ki-mobile-nav-item-current-fg' : 'ki-mobile-nav-item-fg'];
  const captionSource = { opaque: false };
  const text = readAccessibleContent(children, {
    iconName: accessibleIconName,
    onOpaqueContent: () => {
      captionSource.opaque = true;
    },
  });
  const spoken = accessibilityLabel?.trim();
  const name = spoken?.length
    ? spoken
    : captionSource.opaque
      ? undefined
      : (
          text ||
          localized('fallbackLabel', fallbackLabel).replaceAll(
            '{destination}',
            href?.split(/[?#]/u, 1)[0] ?? '',
          )
        ).trim() || undefined;
  const badge = formatCount(count);
  const full = formatCount(count, Number.MAX_VALUE);
  const caption: TextStyle = {
    color: ink,
    textAlign: 'center',
    fontFamily: tokens['ki-mobile-nav-font-family'],
    fontSize: tokens['ki-mobile-nav-item-font-size'],
    fontWeight: tokens['ki-mobile-nav-item-font-weight'],
    lineHeight: tokens['ki-mobile-nav-item-line-height'],
    textDecorationLine: active && !material ? 'underline' : undefined,
  };
  function activate() {
    if (href !== undefined) navigateNative(href, onSelect, undefined, true);
  }
  return (
    <View
      testID={testID}
      style={{
        flexGrow: 1,
        flexBasis: target,
        marginBlock: tokens['ki-mobile-nav-item-margin-block'],
        marginInline: tokens['ki-mobile-nav-item-margin-inline'],
      }}
    >
      <Pressable
        accessibilityRole="tab"
        accessibilityLabel={name}
        accessibilityState={{ selected: active }}
        accessibilityValue={
          full === undefined
            ? undefined
            : {
                text: localized(
                  full === '1' ? 'countLabelOne' : 'countLabel',
                  countLabel,
                ).replaceAll('{count}', full),
              }
        }
        onPress={activate}
        onAccessibilityTap={activate}
        onFocus={() => {
          setFocused(true);
        }}
        onBlur={() => {
          setFocused(false);
        }}
        onHoverIn={() => {
          setHovered(true);
        }}
        onHoverOut={() => {
          setHovered(false);
        }}
        style={({ pressed }) => ({
          flexGrow: 1,
          minWidth: target,
          minHeight: target,
          borderRadius: tokens['ki-mobile-nav-item-radius'],
          alignItems: 'center',
          justifyContent: 'center',
          gap,
          backgroundColor:
            pressed || (hovered && !material && !active)
              ? tokens['ki-mobile-nav-item-active-bg']
              : active && !material
                ? tokens['ki-mobile-nav-item-current-bg']
                : undefined,
          ...((focused || pressed) && {
            outlineColor: tokens['ki-focus-ring-color'],
            outlineWidth: tokens['ki-focus-ring-width'],
            outlineOffset: tokens['ki-focus-ring-offset'],
          }),
        })}
      >
        <View
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          style={{
            flexDirection: 'row',
            justifyContent: 'center',
            alignItems: 'center',
            minHeight: tokens['ki-mobile-nav-indicator-block-size'],
            minWidth: material ? tokens['ki-mobile-nav-indicator-inline-size'] : undefined,
            flexShrink: 1,
            paddingInline: tokens['ki-layout-spacing-xs'],
            gap,
            backgroundColor: indicator ? tokens['ki-mobile-nav-indicator-bg'] : undefined,
            borderRadius: tokens['ki-mobile-nav-indicator-radius'],
            borderWidth: indicator ? tokens['ki-mobile-nav-indicator-outline-width'] : undefined,
            borderColor: indicator ? tokens['ki-mobile-nav-indicator-fg'] : undefined,
          }}
        >
          <View>
            <DecorativeGlyph
              name={iconName}
              size={tokens['ki-mobile-nav-item-icon-size']}
              ink={active ? tokens['ki-mobile-nav-indicator-fg'] : ink}
              strokeWidth={tokens['ki-glyph-stroke-width']}
            />
            {badge !== undefined && (
              <View
                pointerEvents="none"
                style={{
                  position: 'absolute',
                  // Starts where the glyph ends: its box keeps about a twelfth clear.
                  start: (tokens['ki-mobile-nav-item-icon-size'] * 11) / 12,
                  top: -tokens['ki-layout-spacing-xs'],
                }}
              >
                <KiCounter value={count} />
              </View>
            )}
          </View>
        </View>
        <OverlayContent style={caption}>{children}</OverlayContent>
      </Pressable>
    </View>
  );
}
