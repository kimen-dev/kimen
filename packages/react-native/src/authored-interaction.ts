import { Children, isValidElement } from 'react';
import type { ReactElement, ReactNode } from 'react';
import { Pressable, TextInput } from 'react-native';
import type { GestureResponderHandlers } from 'react-native';

import { isMarkedInteractive } from './interactive-mark.js';

interface ActionProps extends GestureResponderHandlers {
  readonly children?: ReactNode;
  readonly accessibilityLabel?: string;
  readonly accessibilityRole?: string;
  readonly role?: string;
  readonly onPress?: unknown;
  readonly onLongPress?: unknown;
  readonly onChange?: unknown;
  readonly onValueChange?: unknown;
  readonly onAccessibilityTap?: unknown;
  readonly onAccessibilityAction?: unknown;
  readonly accessibilityActions?: readonly unknown[];
}

const actionRoles = new Set(['button', 'checkbox', 'link', 'radio', 'switch', 'slider']);

export function isAuthoredControl(node: ReactNode): node is ReactElement<ActionProps> {
  if (!isValidElement<ActionProps>(node)) return false;
  const { type, props } = node;
  return (
    type === Pressable ||
    type === TextInput ||
    (typeof type !== 'string' && isMarkedInteractive(type)) ||
    actionRoles.has(props.role ?? props.accessibilityRole ?? '') ||
    Boolean(props.accessibilityActions?.length) ||
    [
      props.onPress,
      props.onLongPress,
      props.onChange,
      props.onValueChange,
      props.onAccessibilityTap,
      props.onAccessibilityAction,
      props.onStartShouldSetResponder,
      props.onStartShouldSetResponderCapture,
      props.onMoveShouldSetResponder,
      props.onMoveShouldSetResponderCapture,
      props.onResponderGrant,
      props.onResponderMove,
      props.onResponderReject,
      props.onResponderRelease,
      props.onResponderStart,
      props.onResponderEnd,
      props.onResponderTerminate,
      props.onResponderTerminationRequest,
    ].some((handler) => typeof handler === 'function')
  );
}

export function countAuthoredControls(content: ReactNode): number {
  return Children.toArray(content).reduce<number>((count, child) => {
    if (isAuthoredControl(child)) return count + 1;
    return isValidElement<ActionProps>(child)
      ? count + countAuthoredControls(child.props.children)
      : count;
  }, 0);
}
