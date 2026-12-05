import type { AccessibilityActionEvent, GestureResponderEvent, PressableProps } from 'react-native';

import { readAccessibilityProp, nativeDisabled } from './accessibility-props.js';
import type { NativeAccessibilityProps } from './accessibility-props.js';

export interface OverlayPressProps
  extends NativeAccessibilityProps,
    Pick<PressableProps, 'onPress'> {
  onAccessibilityTap?: (() => void) | undefined;
}

type Preventable = Pick<GestureResponderEvent, 'defaultPrevented'>;

export function isOverlayPressDisabled(props: OverlayPressProps): boolean {
  return readAccessibilityProp(props, nativeDisabled) === true;
}

function runPress(props: OverlayPressProps, activate: () => void, event?: GestureResponderEvent) {
  if (!event?.nativeEvent && props.onPress) return;
  if (isOverlayPressDisabled(props) || event?.defaultPrevented) return;
  if (event) props.onPress?.(event);
  if (!event?.defaultPrevented) activate();
}

export function overlayActivation(
  props: OverlayPressProps,
  activate: () => void,
): {
  onPress: (event: GestureResponderEvent) => void;
  onAccessibilityTap?: (event?: Preventable) => void;
} {
  return {
    onPress: (event) => {
      runPress(props, activate, event);
    },
    // Let Pressability deliver native activation unless the author explicitly
    // supplies the platform's event-free accessibility callback.
    ...(props.onAccessibilityTap && {
      onAccessibilityTap: (event?: Preventable) => {
        if (isOverlayPressDisabled(props) || event?.defaultPrevented) return;
        props.onAccessibilityTap?.();
        if (!event?.defaultPrevented) activate();
      },
    }),
  };
}

/** Adapt a non-pointer activation to the authored Pressable callback's event contract. */
function disclosurePressEvent(event: AccessibilityActionEvent): GestureResponderEvent {
  let prevented = event.defaultPrevented === true;
  let stopped = false;
  const time = event.timeStamp;
  return {
    ...event,
    type: 'click',
    dispatchConfig: { registrationName: 'onClick' },
    cancelable: true,
    get defaultPrevented() {
      return prevented;
    },
    preventDefault() {
      prevented = true;
    },
    isDefaultPrevented: () => prevented,
    stopPropagation() {
      stopped = true;
      event.stopPropagation();
    },
    isPropagationStopped: () => stopped,
    persist: () => {
      event.persist();
    },
    nativeEvent: {
      changedTouches: [],
      touches: [],
      identifier: 0,
      locationX: 0,
      locationY: 0,
      pageX: 0,
      pageY: 0,
      timestamp: time,
      target: typeof event.target === 'number' ? event.target : undefined,
    },
    touchHistory: {
      indexOfSingleActiveTouch: -1,
      mostRecentTimeStamp: time,
      numberActiveTouches: 0,
      touchBank: [],
    },
  };
}

export function activateOverlayDisclosure(
  props: OverlayPressProps,
  activate: () => void,
  event: AccessibilityActionEvent,
): void {
  runPress(props, activate, disclosurePressEvent(event));
}
