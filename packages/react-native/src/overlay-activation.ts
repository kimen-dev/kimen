import type { GestureResponderEvent, PressableProps } from 'react-native';

export interface OverlayPressProps
  extends Pick<PressableProps, 'onPress' | 'disabled' | 'accessibilityState'> {
  onAccessibilityTap?: (() => void) | undefined;
}

export function isOverlayPressDisabled(props: OverlayPressProps): boolean {
  return props.disabled === true || props.accessibilityState?.disabled === true;
}

export function overlayActivation(
  props: OverlayPressProps,
  activate: () => void,
): {
  onPress: (event: GestureResponderEvent) => void;
  onAccessibilityTap: (event?: GestureResponderEvent) => void;
} {
  function run(event: GestureResponderEvent | undefined, accessibility: boolean) {
    if (isOverlayPressDisabled(props) || event?.defaultPrevented === true) return;
    if (accessibility && props.onAccessibilityTap) props.onAccessibilityTap();
    else if (event) props.onPress?.(event);
    else if (props.onPress?.length === 0) (props.onPress as () => void)();
    const prevented = (): boolean => event?.defaultPrevented === true;
    if (!prevented()) activate();
  }

  return {
    onPress: (event) => {
      run(event, false);
    },
    onAccessibilityTap: (event) => {
      run(event, true);
    },
  };
}
