import { useState } from 'react';
import type { ReactNode } from 'react';
import { Pressable, Text } from 'react-native';
import type { TextStyle } from 'react-native';

import { useThemeContext } from './theme-context.js';

export function OverlayContent({ children, style }: { children: ReactNode; style: TextStyle }) {
  return typeof children === 'string' || typeof children === 'number' ? (
    <Text style={style}>{children}</Text>
  ) : (
    children
  );
}

interface OverlayActionProps {
  label: string;
  onPress: () => void;
  color: string;
  size?: number | undefined;
  children?: ReactNode;
}

export function OverlayAction({ label, onPress, color, size, children }: OverlayActionProps) {
  const { tokens } = useThemeContext().value;
  const [focused, setFocused] = useState(false);
  const target = Math.max(tokens['ki-layout-touch-target'], size ?? 0);
  return (
    <Pressable
      accessibilityRole="button"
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
        outlineColor: focused ? tokens['ki-focus-ring-color'] : undefined,
        outlineWidth: focused ? tokens['ki-focus-ring-width'] : undefined,
        outlineOffset: focused ? tokens['ki-focus-ring-offset'] : undefined,
        minWidth: target,
        minHeight: target,
        paddingHorizontal: tokens['ki-layout-spacing-xs'],
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: pressed ? tokens['ki-state-layer-pressed'] : undefined,
        borderRadius: tokens['ki-control-radius-item'],
      })}
    >
      {children ?? (
        <Text style={{ color, fontSize: tokens['ki-typography-size-body'] }}>{label}</Text>
      )}
    </Pressable>
  );
}
