import { Pressable, View } from 'react-native';
import type { ReactElement } from 'react';
import { buttonPaint, buttonShadow } from './button-paint.js';
import { buttonText } from './button-text.js';
import { useNativeFocus } from './native-focus.js';
import { usePointerHover } from './pointer-hover.js';
import { useComponentTheme } from './theme-context.js';

export function FormAction({
  label,
  primary,
  disabled,
  activate,
}: {
  readonly label: string;
  readonly primary: boolean;
  readonly disabled: boolean;
  readonly activate: () => void;
}): ReactElement {
  const theme = useComponentTheme('ki-form');
  const { tokens, reducedMotion } = theme;
  const { focused, focusEvents } = useNativeFocus(!disabled);
  const { hovered, pointer } = usePointerHover();
  const target = tokens['ki-control-size-touch'];
  const zero = tokens['ki-layout-spacing-zero'];

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      focusable={!disabled}
      {...focusEvents}
      {...pointer}
      onPress={disabled ? undefined : activate}
      onAccessibilityTap={disabled ? undefined : activate}
      style={{
        minHeight: target,
        minWidth: target,
        alignSelf: 'flex-start',
        flexShrink: 1,
        justifyContent: 'center',
      }}
    >
      {({ pressed }) => {
        const active = pressed && !disabled;
        const fallback = disabled ? 'disabled' : active ? 'active' : 'rest';
        const paint = buttonPaint(
          tokens,
          primary ? 'primary' : 'secondary',
          'neutral',
          'md',
          !disabled && !active && hovered ? 'hover' : fallback,
          fallback,
        );
        const overlay = active
          ? paint.activeOverlay
          : !disabled && hovered
            ? paint.hoverOverlay
            : undefined;
        return (
          <View
            style={{
              backgroundColor: paint.backgroundColor,
              borderColor: paint.borderColor,
              borderRadius: paint.radius,
              borderWidth: tokens['ki-button-border-width'],
              minHeight: paint.height,
              ...buttonShadow(tokens, paint.shadow),
              outlineColor: focused ? tokens['ki-button-focus-ring-color'] : undefined,
              outlineWidth: focused ? tokens['ki-button-focus-ring-width'] : undefined,
              outlineOffset: focused ? tokens['ki-button-focus-ring-offset'] : undefined,
              justifyContent: 'center',
              transform:
                active && !reducedMotion
                  ? [{ scale: tokens['ki-motion-scale-pressed'] }]
                  : undefined,
            }}
          >
            {overlay !== undefined && (
              <View
                pointerEvents="none"
                style={{
                  position: 'absolute',
                  start: zero,
                  end: zero,
                  top: zero,
                  bottom: zero,
                  backgroundColor: overlay,
                  borderRadius: paint.radius,
                }}
              />
            )}
            <View
              style={{
                alignItems: 'center',
                paddingStart: tokens['ki-button-md-padding-inline'],
                paddingEnd: tokens['ki-button-md-padding-inline'],
                paddingVertical: tokens['ki-button-padding-block'],
              }}
            >
              {buttonText(theme, 'md', paint.ink, label)}
            </View>
          </View>
        );
      }}
    </Pressable>
  );
}
