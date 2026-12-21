import { use, useState } from 'react';
import type { ReactNode, Ref } from 'react';
import { Platform, Pressable, View } from 'react-native';
import type { PressableProps, ViewStyle } from 'react-native';
import type { DirectionalFocus } from './directional-focus.js';

import type { NativeBoxShadow } from './generated/theme-types.js';
import { OverlayClosing } from './overlay-closing.js';
import type { OverlayFocusTarget } from './overlay-focus.js';
import { usePointerHover } from './pointer-hover.js';
import { useThemeContext } from './theme-context.js';

interface CompositePaint {
  fill: string;
  ink: string;
  hoverFill?: string;
  hoverOverlay?: string | null;
  shadow?: readonly NativeBoxShadow[] | undefined;
  hoverShadow?: readonly NativeBoxShadow[];
  pressedScale?: number;
  pressedFill?: string;
  pressedInk?: string;
  pressedOverlay?: string | null;
}

interface CompositeActionProps
  extends Pick<
    PressableProps,
    | 'accessibilityRole'
    | 'accessibilityState'
    | 'accessibilityActions'
    | 'onAccessibilityAction'
    | 'screenReaderFocusable'
    | 'nativeID'
    | 'onFocus'
    | 'onBlur'
    | 'testID'
  > {
  label: string;
  disabled?: boolean;
  screenReaderHidden?: boolean;
  onActivate: () => void;
  controlRef?: Ref<OverlayFocusTarget> | undefined;
  navigation?: DirectionalFocus | undefined;
  paint: CompositePaint;
  radius?: number;
  focusStyle?: ViewStyle;
  style?: ViewStyle;
  children: (ink: string) => ReactNode;
}

/**
 * A native action surface with a two-ink focus ring and a token-backed pointer press indicator.
 * Pressability's non-pointer click activates directly. The focus ring and action result
 * provide feedback when the host supplies activation without a press lifecycle.
 */
export function CompositeAction({
  label,
  disabled = false,
  screenReaderHidden = false,
  onActivate,
  controlRef,
  navigation,
  paint,
  radius,
  focusStyle,
  style,
  children,
  accessibilityRole = 'button',
  accessibilityState,
  accessibilityActions,
  onAccessibilityAction,
  screenReaderFocusable,
  nativeID,
  onFocus,
  onBlur,
  testID,
}: CompositeActionProps) {
  const { direction, tokens } = useThemeContext().value;
  const [focused, setFocused] = useState(false);
  const { hovered, pointer } = usePointerHover();
  const hover = hovered && !disabled;
  const closing = use(OverlayClosing);
  function activate(event?: { defaultPrevented?: boolean | undefined }) {
    if (!disabled && !closing?.current && !event?.defaultPrevented) onActivate();
  }
  const zero = tokens['ki-layout-spacing-zero'];
  const corner = radius ?? tokens['ki-control-radius-item'];
  const ringWidth = tokens['ki-focus-ring-width'];
  const focusVisible = focused && !disabled;
  const overlayStyle = {
    position: 'absolute' as const,
    inset: zero,
    borderRadius: corner,
  };
  const innerStroke = (inset: number, borderWidth: number, borderColor: string) => ({
    ...overlayStyle,
    inset,
    borderRadius: Math.max(zero, corner - inset),
    borderWidth,
    borderColor,
  });
  return (
    <Pressable
      ref={controlRef}
      testID={testID}
      {...navigation}
      nativeID={nativeID}
      accessible={!screenReaderHidden && (Platform.OS !== 'android' || !disabled)}
      focusable={!disabled}
      screenReaderFocusable={screenReaderFocusable}
      importantForAccessibility={screenReaderHidden ? 'no' : 'yes'}
      disabled={disabled}
      accessibilityLabel={label}
      accessibilityRole={accessibilityRole}
      accessibilityState={{ ...accessibilityState, disabled }}
      accessibilityActions={accessibilityActions}
      onAccessibilityAction={
        onAccessibilityAction &&
        ((event) => {
          if (!disabled && !closing?.current) onAccessibilityAction(event);
        })
      }
      onPress={activate}
      onAccessibilityTap={activate}
      {...(paint.hoverFill === undefined ? undefined : pointer)}
      onFocus={(event) => {
        if (closing?.current) return;
        setFocused(true);
        onFocus?.(event);
      }}
      onBlur={(event) => {
        if (closing?.current) return;
        setFocused(false);
        onBlur?.(event);
      }}
      style={({ pressed }) => {
        const shadow = (hover && !pressed ? paint.hoverShadow : undefined) ?? paint.shadow;
        const surfaceShadow =
          shadow === undefined || shadow.length === 0
            ? undefined
            : Platform.OS === 'android' && Platform.Version < 28
              ? { elevation: Math.max(zero, ...shadow.map(({ offsetY }) => offsetY)) }
              : { boxShadow: [...shadow] };
        return {
          direction,
          flexDirection: 'row',
          gap: tokens['ki-control-icon-gap'],
          alignItems: 'center',
          justifyContent: 'center',
          paddingHorizontal: tokens['ki-layout-spacing-md'],
          paddingVertical: tokens['ki-layout-spacing-xs'],
          ...style,
          minHeight:
            style?.height ??
            Math.max(tokens['ki-layout-touch-target'], Number(style?.minHeight ?? zero)),
          minWidth:
            style?.width ??
            Math.max(tokens['ki-layout-touch-target'], Number(style?.minWidth ?? zero)),
          borderRadius: corner,
          backgroundColor:
            pressed && !disabled
              ? (paint.pressedFill ?? paint.fill)
              : hover
                ? (paint.hoverFill ?? paint.fill)
                : paint.fill,
          ...surfaceShadow,
          ...(focusVisible && focusStyle),
          transform:
            pressed && !disabled && paint.pressedScale !== undefined
              ? [{ scale: paint.pressedScale }]
              : style?.transform,
        };
      }}
    >
      {({ pressed }) => (
        <>
          {pressed && !disabled && paint.pressedOverlay !== null && (
            <View
              pointerEvents="none"
              style={{
                ...overlayStyle,
                backgroundColor: paint.pressedOverlay ?? tokens['ki-state-layer-pressed'],
              }}
            />
          )}
          {hover && !pressed && paint.hoverOverlay && (
            <View
              pointerEvents="none"
              style={{ ...overlayStyle, backgroundColor: paint.hoverOverlay }}
            />
          )}
          {pressed && !disabled && !focusStyle && (
            <View
              pointerEvents="none"
              style={innerStroke(
                2 * ringWidth,
                tokens['ki-control-border-width'],
                paint.pressedInk ?? paint.ink,
              )}
            />
          )}
          {children(pressed ? (paint.pressedInk ?? paint.ink) : paint.ink)}
          {focusVisible && !focusStyle && (
            <>
              <View
                pointerEvents="none"
                style={innerStroke(zero, ringWidth, tokens['ki-surface-black'])}
              />
              <View
                pointerEvents="none"
                style={innerStroke(ringWidth, ringWidth, tokens['ki-surface-white'])}
              />
            </>
          )}
        </>
      )}
    </Pressable>
  );
}
