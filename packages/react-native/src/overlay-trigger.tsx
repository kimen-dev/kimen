import { cloneElement, isValidElement, useCallback } from 'react';
import type { ReactElement, ReactNode, Ref } from 'react';
import { View } from 'react-native';
import type { PressableProps, ViewProps } from 'react-native';

import { readAccessibilityProp, nativeBusy } from './accessibility-props.js';
import { overlayActivation } from './overlay-activation.js';
import type { OverlayFocusTarget } from './overlay-focus.js';

export interface TriggerProps extends PressableProps {
  href?: string | undefined;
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
  onActivate?: (() => void) | undefined;
  prepare?: (control: ReactElement<TriggerProps>, pilot: boolean) => ReactElement<TriggerProps>;
}

function assignRef(ref: Ref<OverlayFocusTarget> | undefined, target: OverlayFocusTarget | null) {
  if (typeof ref === 'function') return ref(target);
  if (ref) ref.current = target;
}

export function OverlayTrigger({
  anchorRef,
  children,
  joined,
  decorate,
  triggerRef,
  onActivate,
  prepare,
  onLayout,
}: OverlayTriggerProps) {
  const element = isValidElement<TriggerProps>(children) ? children : null;
  const originalRef = element?.props.ref;
  const bindTrigger = useCallback(
    (target: OverlayFocusTarget | null) => {
      const clear = assignRef(originalRef, target);
      assignRef(triggerRef, target);
      return () => {
        if (typeof clear === 'function') clear();
        else assignRef(originalRef, null);
        assignRef(triggerRef, null);
      };
    },
    [originalRef, triggerRef],
  );
  if (!element) return null;
  function enhance(trigger: ReactElement<TriggerProps>, pilot = false) {
    const element = prepare?.(trigger, pilot) ?? trigger;
    const original = element.props;
    const loading = pilot && readAccessibilityProp(original, nativeBusy) === true;
    return cloneElement(element, {
      ...(triggerRef ? { ref: bindTrigger } : {}),
      ...(onActivate && !loading ? overlayActivation(original, onActivate) : {}),
    });
  }

  return (
    <View
      collapsable={false}
      ref={anchorRef}
      onLayout={onLayout}
      style={
        joined
          ? { alignSelf: 'stretch', flexDirection: 'row', flexGrow: 1 }
          : { alignSelf: 'flex-start' }
      }
    >
      {decorate?.(element, enhance) ?? enhance(element)}
    </View>
  );
}
