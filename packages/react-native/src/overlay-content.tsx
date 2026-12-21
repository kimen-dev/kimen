import { Fragment } from 'react';
import type { ReactNode, Ref } from 'react';
import { Pressable, Text } from 'react-native';
import type { AccessibilityRole, LayoutChangeEvent, TextStyle, ViewStyle } from 'react-native';
import { useNativeFocus } from './native-focus.js';

import type { OverlayFocusTarget } from './overlay-focus.js';
import { overlayTextRuns } from './overlay-text.js';
import { useThemeContext } from './theme-context.js';

export function OverlayContent({
  children,
  style,
  selectable,
}: {
  children: ReactNode;
  style: TextStyle;
  selectable?: boolean;
}) {
  return overlayTextRuns(children).map((child, index) =>
    typeof child === 'string' ? (
      <Text key={index} style={style} selectable={selectable}>
        {child}
      </Text>
    ) : (
      <Fragment key={child.key}>{child.node}</Fragment>
    ),
  );
}

interface OverlayActionProps {
  label: string;
  role?: AccessibilityRole;
  controlRef?: Ref<OverlayFocusTarget> | undefined;
  onPress: () => void;
  onLayout?: ((event: LayoutChangeEvent) => void) | undefined;
  color: string;
  size?: number | undefined;
  maxWidth?: number | undefined;
  style?: ViewStyle;
  pressOutline?: string;
  /** A filled appearance, such as a dialog's primary action. */
  fill?:
    | { rest: string; pressed: string; pressedInk?: string; radius: number; padding: number }
    | undefined;
  children?: ReactNode;
}

export function OverlayAction({
  label,
  role = 'button',
  controlRef,
  onPress,
  onLayout,
  color,
  size,
  maxWidth,
  style,
  pressOutline,
  fill,
  children,
}: OverlayActionProps) {
  const { tokens } = useThemeContext().value;
  const { focused, focusEvents } = useNativeFocus();
  const target = Math.max(tokens['ki-layout-touch-target'], size ?? 0);
  return (
    <Pressable
      ref={controlRef}
      accessibilityRole={role}
      accessibilityLabel={label}
      onPress={onPress}
      onLayout={onLayout}
      {...focusEvents}
      onAccessibilityTap={onPress}
      style={({ pressed }) => ({
        outlineColor: focused ? tokens['ki-focus-ring-color'] : pressed ? pressOutline : undefined,
        outlineWidth: focused
          ? tokens['ki-focus-ring-width']
          : pressed && pressOutline
            ? tokens['ki-outline-hairline-width']
            : undefined,
        outlineOffset: focused ? tokens['ki-focus-ring-offset'] : undefined,
        minWidth: target,
        maxWidth,
        minHeight: target,
        paddingHorizontal: fill?.padding ?? tokens['ki-layout-spacing-xs'],
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: fill
          ? fill[pressed ? 'pressed' : 'rest']
          : pressed
            ? tokens['ki-state-layer-pressed']
            : undefined,
        borderRadius: fill?.radius ?? tokens['ki-control-radius-item'],
        ...style,
      })}
    >
      {({ pressed }) =>
        children ?? (
          <Text
            style={{
              color: pressed ? (fill?.pressedInk ?? color) : color,
              fontSize: tokens['ki-typography-size-body'],
              textAlign: maxWidth === undefined ? undefined : 'center',
            }}
          >
            {label}
          </Text>
        )
      }
    </Pressable>
  );
}
