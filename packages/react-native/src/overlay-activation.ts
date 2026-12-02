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
  onAccessibilityTap?: (event?: Preventable) => void;
} {
  function run(action: () => void, event?: Preventable) {
    const prevented = () => event?.defaultPrevented === true;
    if (isOverlayPressDisabled(props) || prevented()) return;
    action();
    if (!prevented()) activate();
  }

  return {
    onPress: (event?: GestureResponderEvent) => {
      if (props.onPress && !event?.nativeEvent) return;
      run(() => {
        if (event) props.onPress?.(event);
      }, event);
    },
    // Let Pressability deliver native activation unless the author explicitly
    // supplies the platform's event-free accessibility callback.
    ...(props.onAccessibilityTap && {
      onAccessibilityTap: (event?: Preventable) => {
        run(() => {
          props.onAccessibilityTap?.();
        }, event);
      },
    }),
  };
}
