import { cloneElement, isValidElement, useCallback } from 'react';
import type { ReactNode, Ref } from 'react';
import { View } from 'react-native';
import type { GestureResponderEvent, PressableProps, ViewProps } from 'react-native';

import { isOverlayPressDisabled, overlayActivation } from './overlay-activation.js';
import type { OverlayPressProps } from './overlay-activation.js';
import type { OverlayFocusTarget } from './overlay-focus.js';

interface TriggerProps extends PressableProps, OverlayPressProps {
  ref?: Ref<OverlayFocusTarget>;
  onAccessibilityTap?: () => void;
}

interface OverlayTriggerProps extends Pick<ViewProps, 'onLayout'> {
  children: ReactNode;
  anchorRef: Ref<OverlayFocusTarget>;
  triggerRef?: Ref<OverlayFocusTarget> | undefined;
  expanded?: boolean | undefined;
  hint?: string | undefined;
  delayLongPress?: number | undefined;
  onActivate?: (() => void) | undefined;
  onHold?: (() => void) | undefined;
  onRelease?: (() => void) | undefined;
  dismissal?: { label: string; dismiss: () => void } | undefined;
}

export function OverlayTrigger({
  anchorRef,
  children,
  triggerRef,
  expanded,
  hint,
  delayLongPress,
  onActivate,
  onHold,
  onRelease,
  dismissal,
  onLayout,
}: OverlayTriggerProps) {
  const element = isValidElement<TriggerProps>(children) ? children : null;
  const originalRef = element?.props.ref;
  const bindTrigger = useCallback(
    (target: OverlayFocusTarget | null) => {
      const clear = typeof originalRef === 'function' ? originalRef(target) : undefined;
      if (originalRef && typeof originalRef !== 'function') originalRef.current = target;
      if (typeof triggerRef === 'function') triggerRef(target);
      else if (triggerRef) triggerRef.current = target;
      return () => {
        if (typeof clear === 'function') clear();
        else if (typeof originalRef === 'function') originalRef(null);
        else if (originalRef) originalRef.current = null;
        if (typeof triggerRef === 'function') triggerRef(null);
        else if (triggerRef) triggerRef.current = null;
      };
    },
    [originalRef, triggerRef],
  );
  if (!element) return null;
  const original = element.props;
  const disabled = isOverlayPressDisabled(original);
  const enhanced = cloneElement(element, {
    ...(triggerRef ? { ref: bindTrigger } : {}),
    ...(expanded === undefined
      ? {}
      : { accessibilityState: { ...original.accessibilityState, expanded } }),
    ...(hint && !disabled
      ? { accessibilityHint: [original.accessibilityHint, hint].filter(Boolean).join(' ') }
      : {}),
    ...(onActivate ? overlayActivation(original, onActivate) : {}),
    ...(dismissal
      ? {
          accessibilityActions: [
            ...(original.accessibilityActions ?? []).filter(({ name }) => name !== 'dismiss'),
            { name: 'dismiss', label: dismissal.label },
          ],
          onAccessibilityAction: (
            event: Parameters<NonNullable<ViewProps['onAccessibilityAction']>>[0],
          ) => {
            if (event.nativeEvent.actionName === 'dismiss') dismissal.dismiss();
            else original.onAccessibilityAction?.(event);
          },
          onAccessibilityEscape: dismissal.dismiss,
        }
      : {}),
    ...(onHold && !disabled
      ? {
          delayLongPress: original.delayLongPress ?? delayLongPress,
          onLongPress: (event: GestureResponderEvent) => {
            original.onLongPress?.(event);
            if (event.defaultPrevented !== true) onHold();
          },
          onPressOut: (event: GestureResponderEvent) => {
            original.onPressOut?.(event);
            onRelease?.();
          },
          onBlur: (event: Parameters<NonNullable<PressableProps['onBlur']>>[0]) => {
            original.onBlur?.(event);
            onRelease?.();
          },
        }
      : {}),
  });
  return (
    <View
      collapsable={false}
      ref={anchorRef}
      onLayout={onLayout}
      style={{ alignSelf: 'flex-start' }}
    >
      {enhanced}
    </View>
  );
}
