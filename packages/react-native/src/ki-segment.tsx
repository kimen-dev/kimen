import { use, useState } from 'react';
import type { ReactElement } from 'react';
import { Platform, Pressable, Text, View } from 'react-native';

import { canonicalGenUiViews } from './genui-registry.js';
import { formContrast, formInk, formPressed } from './form-contrast.js';
import { FormFocusRing } from './form-focus-ring.js';
import { resolveKiSegmentProps } from './generated/ki-segment.js';
import type { KiSegmentProps } from './generated/ki-segment.js';
import { GlyphPresentationContext } from './glyph-presentation.js';
import { overlayTextRuns } from './overlay-text.js';
import { SegmentItemContext } from './segment-context.js';
import { useComponentTheme } from './theme-context.js';

export type { KiSegmentProps } from './generated/ki-segment.js';

export function KiSegment(props: KiSegmentProps): ReactElement {
  const options = resolveKiSegmentProps(props);
  const { tokens, direction, boldText, increasedContrast } =
    useComponentTheme('ki-segmented-control');
  const group = use(SegmentItemContext);
  const [focused, setFocused] = useState(false);
  const disabled = options.disabled || (group?.disabled ?? false);
  const selected = group?.selected ?? false;
  const size = group?.size ?? 'md';
  const compact = size === 'xs';
  const target = Math.max(
    tokens['ki-control-size-touch'],
    tokens[`ki-segmented-control-track-size-${size}`],
  );
  const ink =
    tokens[
      disabled
        ? 'ki-segmented-item-disabled-fg'
        : selected
          ? 'ki-segmented-selected-fg'
          : 'ki-segmented-item-fg'
    ];
  const track = tokens['ki-segmented-track-bg'];
  const idle = tokens[selected ? 'ki-segmented-selected-bg' : 'ki-segmented-item-bg'];
  const press = formPressed(tokens, idle, tokens['ki-surface-s2'], track);
  const edge = increasedContrast
    ? formInk(tokens, tokens['ki-segmented-selected-border-color'], track)
    : tokens['ki-segmented-selected-border-color'];
  const repairBoundary = increasedContrast && formContrast(idle, track, track) < 3;
  const band = Math.max(
    tokens['ki-segmented-selected-border-width'],
    tokens['ki-control-border-width'],
  );
  const zero = tokens['ki-layout-spacing-zero'];
  const legacyShadow = Platform.OS === 'android' && Platform.Version < 28;
  const activate = () => {
    if (!disabled) group?.activate();
  };

  return (
    <Pressable
      testID={options.testID}
      accessible={Platform.OS !== 'android' || !disabled}
      screenReaderFocusable={disabled && Platform.OS === 'android'}
      importantForAccessibility="yes"
      accessibilityRole="radio"
      accessibilityLabel={options.accessibleLabel}
      accessibilityState={{ checked: selected, disabled }}
      disabled={disabled}
      focusable={!disabled}
      onFocus={() => {
        setFocused(true);
      }}
      onBlur={() => {
        setFocused(false);
      }}
      onPress={activate}
      onAccessibilityTap={activate}
      style={({ pressed }) => ({
        direction,
        flexBasis: group?.fullWidth ? tokens['ki-layout-spacing-zero'] : undefined,
        flexGrow: group?.fullWidth ? 1 : undefined,
        flexShrink: 1,
        minWidth: target,
        minHeight: target,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: tokens['ki-segment-gap'],
        borderRadius: tokens['ki-segmented-item-radius'],
        paddingStart:
          tokens[compact ? 'ki-segment-padding-inline-xs' : 'ki-segment-padding-inline'],
        paddingEnd: tokens[compact ? 'ki-segment-padding-inline-xs' : 'ki-segment-padding-inline'],
        backgroundColor: pressed && !disabled ? press : idle,
        borderWidth: selected ? band : undefined,
        borderColor: selected ? edge : undefined,
        boxShadow:
          selected && !legacyShadow ? [...tokens['ki-segmented-selected-shadow']] : undefined,
      })}
    >
      {({ pressed }) => (
        <>
          {selected && repairBoundary && (
            <View
              pointerEvents="none"
              style={{
                position: 'absolute',
                start: zero,
                end: zero,
                top: zero,
                bottom: zero,
                borderRadius: tokens['ki-segmented-item-radius'] - band,
                borderWidth: band,
                borderColor: formInk(tokens, edge, pressed ? press : idle),
              }}
            />
          )}
          {options.start != null && (
            <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
              <GlyphPresentationContext.Provider
                value={{
                  color: pressed ? tokens['ki-text-high-em'] : ink,
                  size: tokens['ki-segment-icon-size'],
                }}
              >
                {overlayTextRuns(options.start).map((item, index) =>
                  typeof item === 'string' ? (
                    <Text key={index} style={{ color: ink }}>
                      {item}
                    </Text>
                  ) : (
                    item.node
                  ),
                )}
              </GlyphPresentationContext.Provider>
            </View>
          )}
          <Text
            style={{
              color: pressed ? tokens['ki-text-high-em'] : ink,
              flexShrink: 1,
              textAlign: 'center',
              fontFamily: tokens['ki-typography-family-base'],
              fontSize: tokens[compact ? 'ki-segment-font-size-xs' : 'ki-segment-font-size'],
              lineHeight: tokens[compact ? 'ki-segment-line-height-xs' : 'ki-segment-line-height'],
              fontWeight: boldText
                ? tokens['ki-typography-weight-body-bold']
                : tokens['ki-segment-font-weight'],
            }}
          >
            {options.children}
          </Text>
          {focused && !disabled && (
            <FormFocusRing tokens={tokens} radius={tokens['ki-segmented-item-radius']} />
          )}
        </>
      )}
    </Pressable>
  );
}

canonicalGenUiViews.set(KiSegment, 'ki-segment');
