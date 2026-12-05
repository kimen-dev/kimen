import { use, useState } from 'react';
import type { ReactNode, Ref } from 'react';
import { Platform, Pressable, View } from 'react-native';
import type { PressableProps, ViewStyle } from 'react-native';

import type { NativeBoxShadow } from './generated/theme-types.js';
import { overlayActivation } from './overlay-activation.js';
import { OverlayClosing } from './overlay-closing.js';
import type { OverlayFocusTarget } from './overlay-focus.js';
import { usePointerHover } from './pointer-hover.js';
import { useThemeContext } from './theme-context.js';

interface CompositePaint {
  fill: string;
  ink: string;
  hoverFill?: string;
  hoverOverlay?: string | null;
  shadow?: readonly NativeBoxShadow[];
  hoverShadow?: readonly NativeBoxShadow[];
  pressedScale?: number;
  pressedFill?: string;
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
  > {
  label: string;
  disabled?: boolean;
  screenReaderHidden?: boolean;
  onActivate: () => void;
  controlRef?: Ref<OverlayFocusTarget> | undefined;
  paint: CompositePaint;
  radius?: number;
  style?: ViewStyle;
  children: (ink: string) => ReactNode;
}

/**
 * A native action surface with a two-ink focus ring and a token-backed pointer press indicator.
 * RN 0.88 sends hardware Space and Enter through Pressability's non-pointer click path.
 * This path activates directly. The focus ring and action result provide the visible feedback.
 */
export function CompositeAction({
  label,
  disabled = false,
  screenReaderHidden = false,
  onActivate,
  controlRef,
  paint,
  radius,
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
}: CompositeActionProps) {
  const { direction, tokens } = useThemeContext().value;
  const [focused, setFocused] = useState(false);
  const { hovered, pointer } = usePointerHover();
  const hover = hovered && !disabled;
  const closing = use(OverlayClosing);
  const activation = overlayActivation({ disabled, onAccessibilityTap: () => undefined }, () => {
    if (!closing?.current) onActivate();
  });
  const zero = tokens['ki-layout-spacing-zero'];
  const corner = radius ?? tokens['ki-control-radius-item'];
  const ringWidth = tokens['ki-focus-ring-width'];
  const pressInset = 2 * ringWidth;
  const darkInk = tokens['ki-surface-black'];
  const lightInk = tokens['ki-surface-white'];
  const overlayStyle = {
    position: 'absolute' as const,
    top: zero,
    bottom: zero,
    start: zero,
    end: zero,
    borderRadius: corner,
  };
  return (
    <Pressable
      ref={controlRef}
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
      {...activation}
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
          shadow === undefined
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
          backgroundColor: pressed
            ? (paint.pressedFill ?? paint.fill)
            : hover
              ? (paint.hoverFill ?? paint.fill)
              : paint.fill,
          ...surfaceShadow,
          transform:
            pressed && paint.pressedScale !== undefined
              ? [{ scale: paint.pressedScale }]
              : style?.transform,
        };
      }}
    >
      {({ pressed }) => (
        <>
          {hover && !pressed && paint.hoverOverlay && (
            <View
              pointerEvents="none"
              style={{ ...overlayStyle, backgroundColor: paint.hoverOverlay }}
            />
          )}
          {pressed && (
            <>
              {paint.pressedOverlay !== null && (
                <View
                  pointerEvents="none"
                  style={{
                    ...overlayStyle,
                    backgroundColor: paint.pressedOverlay ?? tokens['ki-state-layer-pressed'],
                  }}
                />
              )}
              <View
                pointerEvents="none"
                style={{
                  ...overlayStyle,
                  top: pressInset,
                  bottom: pressInset,
                  start: pressInset,
                  end: pressInset,
                  borderRadius: Math.max(zero, corner - pressInset),
                  borderWidth: tokens['ki-control-border-width'],
                  borderColor: paint.ink,
                }}
              />
            </>
          )}
          {children(paint.ink)}
          {focused && !disabled && (
            <>
              <View
                pointerEvents="none"
                style={{ ...overlayStyle, borderWidth: ringWidth, borderColor: darkInk }}
              />
              <View
                pointerEvents="none"
                style={{
                  ...overlayStyle,
                  top: ringWidth,
                  bottom: ringWidth,
                  start: ringWidth,
                  end: ringWidth,
                  borderRadius: Math.max(zero, corner - ringWidth),
                  borderWidth: ringWidth,
                  borderColor: lightInk,
                }}
              />
            </>
          )}
        </>
      )}
    </Pressable>
  );
}
