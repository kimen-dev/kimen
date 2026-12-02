import type { GestureResponderEvent, PressableProps } from 'react-native';

export interface OverlayPressProps
  extends Pick<PressableProps, 'onPress' | 'disabled' | 'accessibilityState'> {
  onAccessibilityTap?: (() => void) | undefined;
}

type Preventable = Pick<GestureResponderEvent, 'defaultPrevented'>;

export function isOverlayPressDisabled(props: OverlayPressProps): boolean {
  return props.disabled === true || props.accessibilityState?.disabled === true;
}

export function overlayActivation(
  props: OverlayPressProps,
  activate: () => void,
): {
  onPress: (event: GestureResponderEvent) => void;
  onAccessibilityTap: (event?: Preventable) => void;
} {
  function run(action: () => void, event?: Preventable) {
    const prevented = () => event?.defaultPrevented === true;
    if (isOverlayPressDisabled(props) || prevented()) return;
    action();
    if (!prevented()) activate();
  }

  return {
    onPress: (event) => {
      run(() => props.onPress?.(event), event);
    },
    onAccessibilityTap: (event) => {
      if (props.onAccessibilityTap) run(props.onAccessibilityTap, event);
      else if (!props.onPress || props.onPress.length === 0) {
        // Fabric supplies no touch data for an accessibility tap.
        run(() => (props.onPress as (() => void) | undefined)?.(), event);
      }
    },
  };
}
