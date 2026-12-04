import { cloneElement, isValidElement, useCallback } from 'react';
import type { ReactElement, ReactNode, Ref } from 'react';
import { View } from 'react-native';
import type { PressableProps, ViewProps } from 'react-native';

import { overlayActivation } from './overlay-activation.js';
import type { OverlayPressProps } from './overlay-activation.js';
import type { OverlayFocusTarget } from './overlay-focus.js';

export interface TriggerProps extends PressableProps, OverlayPressProps {
  ref?: Ref<OverlayFocusTarget>;
  onAccessibilityTap?: (() => void) | undefined;
}

export interface OverlayTriggerProps extends Pick<ViewProps, 'onLayout'> {
  children: ReactNode;
  joined?: boolean | undefined;
  decorate?: (
    element: ReactElement<TriggerProps>,
    enhance: (control: ReactElement<TriggerProps>, pilot: boolean) => ReactElement<TriggerProps>,
  ) => ReactElement;
  anchorRef: Ref<OverlayFocusTarget>;
  triggerRef?: Ref<OverlayFocusTarget> | undefined;
  expanded?: boolean | undefined;
  onActivate?: (() => void) | undefined;
  prepare?: (control: ReactElement<TriggerProps>, pilot: boolean) => ReactElement<TriggerProps>;
}

export function OverlayTrigger({
  anchorRef,
  children,
  joined,
  decorate,
  triggerRef,
  expanded,
  onActivate,
  prepare,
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
  const anchorStyle = {
    alignSelf: joined ? 'stretch' : 'flex-start',
    flexGrow: joined ? 1 : undefined,
  } as const;
  function enhance(trigger: ReactElement<TriggerProps>, pilot = false) {
    const element = prepare?.(trigger, pilot) ?? trigger;
    const original = element.props;
    const loading = pilot && original.accessibilityState?.busy;
    return cloneElement(element, {
      ...(triggerRef ? { ref: bindTrigger } : {}),
      ...(expanded === undefined
        ? {}
        : { accessibilityState: { ...original.accessibilityState, expanded } }),
      ...(onActivate && !loading ? overlayActivation(original, onActivate) : {}),
    });
  }

  return (
    <View collapsable={false} ref={anchorRef} onLayout={onLayout} style={anchorStyle}>
      {decorate?.(element, enhance) ?? enhance(element)}
    </View>
  );
}
