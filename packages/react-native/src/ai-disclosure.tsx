import { useLayoutEffect, useRef, useState } from 'react';
import type { ReactElement, ReactNode } from 'react';
import { Platform, Pressable, StyleSheet, View } from 'react-native';
import type { AccessibilityRole, ViewProps, StyleProp, ViewStyle } from 'react-native';

import { usePointerHover } from './pointer-hover.js';
import { useThemeContext } from './theme-context.js';

export function useDisclosure(
  value: boolean | undefined,
  fallback = false,
  onChange?: (open: boolean) => void,
): readonly [boolean, () => void, (open: boolean) => void] {
  const [disclosure, setDisclosure] = useState({
    value,
    current: value,
    user: false,
  });
  if (value !== disclosure.value) setDisclosure({ value, current: value, user: false });
  const open = (value === disclosure.value ? disclosure.current : value) ?? fallback;
  const requested = useRef(open);
  const committed = useRef(open);
  useLayoutEffect(() => {
    const previous = committed.current;
    committed.current = open;
    requested.current = open;
    if (previous !== open && disclosure.user) onChange?.(open);
  }, [open, disclosure.user, onChange]);

  function setOpen(next: boolean): void {
    if (next === requested.current) return;
    requested.current = next;
    setDisclosure({ value, current: next, user: true });
  }

  return [
    open,
    () => {
      setOpen(!requested.current);
    },
    setOpen,
  ];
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
  testID?: string | undefined;
  label: string;
  hint?: string | undefined;
  expanded?: boolean | undefined;
  style?: StyleProp<ViewStyle>;
  role?: AccessibilityRole;
  onActivate: () => void;
  onExpandedChange?: (open: boolean) => void;
  hoverOverlay?: string | null;
  paint?: (pressed: boolean, hovered: boolean) => StyleProp<ViewStyle>;
  children: ReactNode | ((pressed: boolean, hovered: boolean) => ReactNode);
}

/** Shared native focus and activation for compact disclosure headers and leaf actions. */
export function DisclosureAction({
  label,
  hint,
  expanded,
  style,
  paint,
  hoverOverlay,
  role = 'button',
  onActivate,
  onExpandedChange,
  children,
  testID,
}: DisclosureActionProps): ReactElement {
  const {
    value: { direction, tokens },
  } = useThemeContext();
  const [focused, setFocused] = useState(false);
  const [pressed, setPressed] = useState(false);
  const { hovered, pointer } = usePointerHover();
  const hover = hovered && !pressed;
  const androidDisclosure = Platform.OS === 'android' && expanded !== undefined && onExpandedChange;

  return (
    <Pressable
      testID={testID}
      {...(hoverOverlay === undefined && paint === undefined ? undefined : pointer)}
      accessibilityRole={role}
      accessibilityLabel={label}
      accessibilityHint={hint}
      accessibilityState={expanded === undefined ? undefined : { expanded }}
      focusable
      accessibilityActions={
        androidDisclosure ? [{ name: expanded ? 'collapse' : 'expand' }] : undefined
      }
      onAccessibilityAction={
        androidDisclosure
          ? ({ nativeEvent: { actionName } }) => {
              if (actionName === 'expand' || actionName === 'collapse') {
                androidDisclosure(actionName === 'expand');
              }
            }
          : undefined
      }
      onAccessibilityTap={Platform.OS === 'ios' ? onActivate : undefined}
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
        paint?.(pressed, hover),
        focused && {
          outlineColor: tokens['ki-focus-ring-color'],
          outlineWidth: tokens['ki-focus-ring-width'],
          outlineOffset: tokens['ki-focus-ring-offset'],
        },
      ]}
    >
      {hover && hoverOverlay && (
        <View
          pointerEvents="none"
          style={{
            position: 'absolute',
            inset: tokens['ki-layout-spacing-zero'],
            borderRadius: StyleSheet.flatten(style)?.borderRadius,
            backgroundColor: hoverOverlay,
          }}
        />
      )}
      {typeof children === 'function' ? children(pressed, hover) : children}
    </Pressable>
  );
}
