import { cloneElement, isValidElement, useCallback } from 'react';
import type { ReactElement, ReactNode, Ref } from 'react';
import { Platform, View } from 'react-native';
import type { AccessibilityActionEvent, PressableProps, ViewProps } from 'react-native';

import { disclosureActions } from './disclosure-actions.js';
import { isOverlayPressDisabled, overlayActivation } from './overlay-activation.js';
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
    const loading = pilot && original.accessibilityState?.busy === true;
    const unavailable = loading || isOverlayPressDisabled(original);
    const clearExpanded = expanded !== undefined && unavailable && Platform.OS === 'android';
    const disclosure =
      expanded !== undefined &&
      onActivate &&
      disclosureActions(expanded, unavailable, (requested) => {
        if (requested !== expanded) onActivate();
      });
    const extraActions = original.accessibilityActions?.filter(
      (action) => action.name !== 'expand' && action.name !== 'collapse',
    );
    return cloneElement(element, {
      // Android keeps the synthesized disclosure action on its host after the state is removed.
      ...(clearExpanded && { key: `${element.key ?? ''}:unavailable` }),
      ...(triggerRef ? { ref: bindTrigger } : {}),
      ...(expanded === undefined
        ? {}
        : {
            accessibilityState: {
              ...original.accessibilityState,
              expanded: clearExpanded ? undefined : expanded,
            },
          }),
      ...disclosure,
      ...(disclosure &&
        extraActions?.length && {
          accessibilityActions: [...extraActions, ...(disclosure.accessibilityActions ?? [])],
          onAccessibilityAction(event: AccessibilityActionEvent) {
            const { actionName } = event.nativeEvent;
            if (actionName === 'expand' || actionName === 'collapse') {
              disclosure.onAccessibilityAction?.(event);
            } else {
              original.onAccessibilityAction?.(event);
            }
          },
        }),
      ...(onActivate && !loading ? overlayActivation(original, onActivate) : {}),
    });
  }

  return (
    <View collapsable={false} ref={anchorRef} onLayout={onLayout} style={anchorStyle}>
      {decorate?.(element, enhance) ?? enhance(element)}
    </View>
  );
}
