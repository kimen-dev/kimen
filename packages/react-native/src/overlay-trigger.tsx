import { cloneElement, isValidElement, use, useCallback } from 'react';
import type { ReactElement, ReactNode, Ref } from 'react';
import { View } from 'react-native';
import type { GestureResponderEvent, PressableProps, ViewProps } from 'react-native';

import { GroupedAnchorPresentation } from './grouped-anchor.js';
import { GroupedControl } from './grouped-control.js';
import { isOverlayControl } from './overlay-control.js';
import { isOverlayPressDisabled, overlayActivation } from './overlay-activation.js';
import type { OverlayPressProps } from './overlay-activation.js';
import type { OverlayFocusTarget } from './overlay-focus.js';

interface TriggerProps extends PressableProps, OverlayPressProps {
  ref?: Ref<OverlayFocusTarget>;
  onAccessibilityTap?: (() => void) | undefined;
}

interface OverlayTriggerProps extends Pick<ViewProps, 'onLayout'> {
  children: ReactNode;
  anchorRef: Ref<OverlayFocusTarget>;
  triggerRef?: Ref<OverlayFocusTarget> | undefined;
  expanded?: boolean | undefined;
  hint?: string | undefined;
  delayLongPress?: number | undefined;
  onActivate?: (() => void) | undefined;
  onFocus?: (() => void) | undefined;
  onBlur?: (() => void) | undefined;
  onHold?: (() => void) | undefined;
  onRelease?: (() => void) | undefined;
}

export function OverlayTrigger({
  anchorRef,
  children,
  triggerRef,
  expanded,
  hint,
  delayLongPress,
  onActivate,
  onFocus,
  onBlur,
  onHold,
  onRelease,
  onLayout,
}: OverlayTriggerProps) {
  const group = use(GroupedAnchorPresentation);
  const inherited = use(GroupedControl);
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
  const presentation = group?.anchor === element ? group.presentation : inherited;
  const joined = presentation?.joined;
  const anchorStyle = {
    alignSelf: joined ? 'stretch' : 'flex-start',
    flexGrow: joined ? 1 : undefined,
  } as const;
  function enhance(trigger: ReactElement<TriggerProps>, pilot = false) {
    const original = trigger.props;
    const loading = pilot && original.accessibilityState?.busy;
    const disabled = isOverlayPressDisabled(original) || loading;
    return cloneElement(trigger, {
      ...(triggerRef ? { ref: bindTrigger } : {}),
      ...(expanded === undefined
        ? {}
        : { accessibilityState: { ...original.accessibilityState, expanded } }),
      ...(hint && !disabled && hint !== original.accessibilityLabel
        ? { accessibilityHint: [original.accessibilityHint, hint].filter(Boolean).join(' ') }
        : {}),
      ...(onActivate && !loading ? overlayActivation(original, onActivate) : {}),
      ...(onFocus && !disabled
        ? {
            onFocus: (event: Parameters<NonNullable<PressableProps['onFocus']>>[0]) => {
              original.onFocus?.(event);
              onFocus();
            },
          }
        : {}),
      ...(onBlur
        ? {
            onBlur: (event: Parameters<NonNullable<PressableProps['onBlur']>>[0]) => {
              original.onBlur?.(event);
              onBlur();
            },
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
          }
        : {}),
    });
  }

  return (
    <View collapsable={false} ref={anchorRef} onLayout={onLayout} style={anchorStyle}>
      {isOverlayControl(element.type) ? (
        <GroupedControl.Provider
          value={{
            ...presentation,
            decorate: (control, state) => {
              const trigger = enhance(control, true);
              return presentation?.decorate?.(trigger, state) ?? trigger;
            },
          }}
        >
          {element}
        </GroupedControl.Provider>
      ) : (
        enhance(element)
      )}
    </View>
  );
}
