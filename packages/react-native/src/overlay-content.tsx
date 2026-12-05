import { Fragment, useState } from 'react';
import type { ReactNode, Ref } from 'react';
import { Pressable, Text } from 'react-native';
import type { AccessibilityRole, TextStyle, ViewStyle } from 'react-native';

import type { OverlayFocusTarget } from './overlay-focus.js';
import { overlayTextRuns } from './overlay-text.js';
import { useThemeContext } from './theme-context.js';

export function OverlayContent({ children, style }: { children: ReactNode; style: TextStyle }) {
  return overlayTextRuns(children).map((child, index) =>
    typeof child === 'string' ? (
      <Text key={index} style={style}>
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
  color: string;
  size?: number | undefined;
  maxWidth?: number | undefined;
  style?: ViewStyle;
  pressOutline?: string;
  children?: ReactNode;
}

export function OverlayAction({
  label,
  role = 'button',
  controlRef,
  onPress,
  color,
  size,
  maxWidth,
  style,
  pressOutline,
  children,
}: OverlayActionProps) {
  const { tokens } = useThemeContext().value;
  const [focused, setFocused] = useState(false);
  const target = Math.max(tokens['ki-layout-touch-target'], size ?? 0);
  return (
    <Pressable
      ref={controlRef}
      accessibilityRole={role}
      accessibilityLabel={label}
      onPress={onPress}
      onFocus={() => {
        setFocused(true);
      }}
      onBlur={() => {
        setFocused(false);
      }}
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
        paddingHorizontal: tokens['ki-layout-spacing-xs'],
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: pressed ? tokens['ki-state-layer-pressed'] : undefined,
        borderRadius: tokens['ki-control-radius-item'],
        ...style,
      })}
    >
      {children ?? (
        <Text
          style={{
            color,
            fontSize: tokens['ki-typography-size-body'],
            textAlign: maxWidth === undefined ? undefined : 'center',
          }}
        >
          {label}
        </Text>
      )}
    </Pressable>
  );
}
