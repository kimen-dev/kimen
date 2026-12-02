import { useLayoutEffect, useRef, useState } from 'react';
import type { ReactElement, ReactNode } from 'react';
import { Pressable, View } from 'react-native';
import type { AccessibilityRole, ViewProps, StyleProp, ViewStyle } from 'react-native';

import { useThemeContext } from './theme-context.js';

export function useDisclosure(
  value: boolean | undefined,
  fallback = false,
  onChange?: (open: boolean) => void,
): readonly [boolean, () => void] {
  const [disclosure, setDisclosure] = useState({ value, current: value });
  if (value !== disclosure.value) setDisclosure({ value, current: value });
  const open = (value === disclosure.value ? disclosure.current : value) ?? fallback;
  const latest = useRef(open);
  useLayoutEffect(() => {
    latest.current = open;
  }, [open]);

  function toggle() {
    const next = !latest.current;
    latest.current = next;
    setDisclosure({ value, current: next });
    onChange?.(next);
  }

  return [open, toggle];
}

export function DisclosureBody({
  open,
  style,
  ...props
}: Pick<ViewProps, 'children' | 'style' | 'accessibilityRole'> & { open: boolean }): ReactElement {
  return (
    <View
      {...props}
      accessibilityElementsHidden={!open}
      importantForAccessibility={open ? 'auto' : 'no-hide-descendants'}
      style={[style, !open && { display: 'none' }]}
    />
  );
}

interface DisclosureActionProps {
  label: string;
  hint?: string | undefined;
  expanded?: boolean | undefined;
  style?: StyleProp<ViewStyle>;
  role?: AccessibilityRole;
  onActivate: () => void;
  paint?: (pressed: boolean) => StyleProp<ViewStyle>;
  children: ReactNode | ((pressed: boolean) => ReactNode);
}

/** Shared native focus and activation for compact disclosure headers and leaf actions. */
export function DisclosureAction({
  label,
  hint,
  expanded,
  style,
  paint,
  role = 'button',
  onActivate,
  children,
}: DisclosureActionProps): ReactElement {
  const {
    value: { direction, tokens },
  } = useThemeContext();
  const [focused, setFocused] = useState(false);
  const [pressed, setPressed] = useState(false);

  return (
    <Pressable
      accessibilityRole={role}
      accessibilityLabel={label}
      accessibilityHint={hint}
      accessibilityState={expanded === undefined ? undefined : { expanded }}
      focusable
      onAccessibilityTap={onActivate}
      onPress={onActivate}
      onFocus={() => {
        setFocused(true);
      }}
      onBlur={() => {
        setFocused(false);
      }}
      onPressIn={() => {
        setPressed(true);
      }}
      onPressOut={() => {
        setPressed(false);
      }}
      style={[
        {
          direction,
          minWidth: tokens['ki-control-size-touch'],
          minHeight: tokens['ki-control-size-touch'],
          alignItems: 'center',
          justifyContent: 'center',
        },
        style,
        paint?.(pressed),
        focused && {
          outlineColor: tokens['ki-focus-ring-color'],
          outlineWidth: tokens['ki-focus-ring-width'],
          outlineOffset: tokens['ki-focus-ring-offset'],
        },
      ]}
    >
      {typeof children === 'function' ? children(pressed) : children}
    </Pressable>
  );
}
