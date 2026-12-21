import { use, useCallback, useState } from 'react';
import type { ReactElement } from 'react';
import { Platform, Pressable, Text, View } from 'react-native';
import type { OverlayFocusTarget } from './overlay-focus.js';

import { canonicalGenUiViews } from './genui-registry.js';
import { resolveKiTabProps } from './generated/ki-tab.js';
import type { KiTabProps } from './generated/ki-tab.js';
import { TabPresentationContext } from './tab-context.js';
import { tabName } from './tab-name.js';
import { textSegments } from './text-segments.js';
import { disabledAndroidFocus } from './navigation-accessibility.js';
import { useComponentTheme } from './theme-context.js';

export type { KiTabProps } from './generated/ki-tab.js';

export function KiTab(props: KiTabProps): ReactElement | null {
  const resolved = resolveKiTabProps(props);
  const { children, disabled, end, icon, selected, start } = resolved;
  const presentation = use(TabPresentationContext);
  const { tokens, direction, boldText } = useComponentTheme('ki-tab');
  const [focused, setFocused] = useState(false);
  const name = tabName(resolved);
  const label = presentation?.label ?? name.label;
  const recordTarget = presentation?.recordTarget;
  const targetKey = presentation?.targetKey;
  const bindTarget = useCallback(
    (target: OverlayFocusTarget | null) => {
      if (targetKey !== undefined) recordTarget?.(targetKey, target);
    },
    [recordTarget, targetKey],
  );
  if (name.unlabeledIcon) return null;
  const active = presentation?.selected ?? selected;
  const available = presentation?.focusable ?? !disabled;
  const size = presentation?.size ?? 'md';
  const secondary = presentation?.variant === 'secondary';
  const stacked = icon != null && (presentation?.iconLayout ?? 'stacked') === 'stacked';
  const selection = active ? 'selected' : 'unselected';
  const fontSize = size === 'md' ? tokens['ki-tab-font-size'] : tokens[`ki-tab-${size}-font-size`];
  const lineHeight =
    size === 'md' ? tokens['ki-tab-line-height'] : tokens[`ki-tab-${size}-line-height`];
  const minSize =
    size === 'md' ? tokens['ki-tab-min-block-size'] : tokens[`ki-tab-${size}-min-block-size`];
  const minHeight = Math.max(
    tokens['ki-layout-touch-target'],
    stacked ? tokens['ki-tab-icon-stacked-min-block-size'] : minSize,
  );
  const indicatorHeight = secondary
    ? tokens['ki-tab-secondary-indicator-height']
    : tokens['ki-tab-primary-indicator-height'];
  const indicatorRadius = secondary
    ? tokens['ki-layout-spacing-zero']
    : tokens['ki-tab-indicator-radius'];
  const ink = !available
    ? tokens[`ki-tab-${selection}-disabled-fg`]
    : secondary
      ? tokens[`ki-tabs-secondary-${selection}-rest-fg`]
      : tokens[`ki-tab-${selection}-rest-fg`];
  function activate() {
    if (available) presentation?.onActivate();
  }

  return (
    <Pressable
      testID={resolved.testID}
      ref={recordTarget && Platform.OS === 'android' ? bindTarget : undefined}
      {...presentation?.navigation}
      accessibilityRole="tab"
      accessibilityLabel={label ? label : undefined}
      accessibilityState={{ disabled: !available, selected: active }}
      disabled={!available}
      focusable={available}
      {...disabledAndroidFocus(!available)}
      onAccessibilityTap={activate}
      onPress={activate}
      onFocus={() => {
        setFocused(true);
      }}
      onBlur={() => {
        setFocused(false);
      }}
      style={({ pressed }) => ({
        direction,
        justifyContent: 'center',
        alignItems: 'center',
        minHeight,
        minWidth: tokens['ki-layout-touch-target'],
        paddingInline: tokens['ki-tab-padding-inline'],
        borderRadius: tokens['ki-tab-radius'],
        outlineColor: focused && available ? tokens['ki-tab-focus-ring-color'] : undefined,
        outlineWidth: focused && available ? tokens['ki-tab-focus-ring-width'] : undefined,
        outlineOffset: -tokens['ki-tab-focus-ring-width'],
        outlineStyle: 'solid',
        backgroundColor: !available
          ? tokens[`ki-tab-${selection}-disabled-bg`]
          : pressed
            ? tokens[`ki-tab-${selection}-active-bg`]
            : secondary
              ? tokens[`ki-tabs-secondary-${selection}-rest-bg`]
              : tokens[`ki-tab-${selection}-rest-bg`],
      })}
    >
      {({ pressed }) => (
        <>
          <View
            style={{
              direction,
              flexGrow: 1,
              flexDirection: stacked ? 'column' : 'row',
              alignItems: 'center',
              justifyContent: 'center',
              gap: stacked ? tokens['ki-tab-icon-stacked-gap'] : tokens['ki-tab-icon-inline-gap'],
              paddingBlockEnd: tokens['ki-tab-padding-block-end'],
            }}
          >
            {start != null && (
              <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
                {textSegments(start, {
                  color: ink,
                  fontSize,
                  lineHeight,
                  fontFamily: tokens['ki-typography-family-body'],
                })}
              </View>
            )}
            {icon != null && (
              <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
                {textSegments(icon, {
                  color: ink,
                  fontSize,
                  lineHeight,
                  fontFamily: tokens['ki-typography-family-body'],
                })}
              </View>
            )}
            <Text
              style={{
                flexShrink: 1,
                color: pressed && available ? tokens[`ki-tab-${selection}-active-fg`] : ink,
                fontFamily: tokens['ki-typography-family-body'],
                fontSize,
                fontWeight: boldText
                  ? tokens['ki-typography-weight-body-bold']
                  : tokens['ki-tab-font-weight'],
                lineHeight,
              }}
            >
              {children}
            </Text>
            {end != null && (
              <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
                {textSegments(end, {
                  color: ink,
                  fontSize,
                  lineHeight,
                  fontFamily: tokens['ki-typography-family-body'],
                })}
              </View>
            )}
            {active && !secondary && (
              <View
                style={{
                  position: 'absolute',
                  start: tokens['ki-layout-spacing-zero'],
                  end: tokens['ki-layout-spacing-zero'],
                  bottom: tokens['ki-layout-spacing-zero'],
                  height: indicatorHeight,
                  backgroundColor: tokens['ki-tab-indicator-color'],
                  borderStartStartRadius: indicatorRadius,
                  borderStartEndRadius: indicatorRadius,
                }}
              />
            )}
          </View>
          {active && secondary && (
            <View
              style={{
                position: 'absolute',
                alignSelf: 'stretch',
                start: tokens['ki-layout-spacing-zero'],
                end: tokens['ki-layout-spacing-zero'],
                bottom: tokens['ki-layout-spacing-zero'],
                height: indicatorHeight,
                backgroundColor: tokens['ki-tab-indicator-color'],
              }}
            />
          )}
        </>
      )}
    </Pressable>
  );
}

canonicalGenUiViews.set(KiTab, 'ki-tab');
