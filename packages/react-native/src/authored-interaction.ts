import { isValidElement } from 'react';
import type { ReactElement, ReactNode } from 'react';
import { Pressable, Switch, TextInput } from 'react-native';
import type { ViewProps } from 'react-native';

import {
  readAccessibilityProp,
  nativeLabelledBy,
  nativeName,
  nativeRole,
} from './accessibility-props.js';
import { isAccessibilitySubtreeHidden } from './accessibility-visibility.js';
import { authoredChildren } from './authored-children.js';
import { isMarkedInteractive } from './interactive-mark.js';

type AccessibleNameProps = Pick<
  ViewProps,
  'accessibilityLabel' | 'accessibilityLabelledBy' | 'aria-label' | 'aria-labelledby'
>;

interface ActionProps
  extends AccessibleNameProps,
    Pick<
      ViewProps,
      | 'role'
      | 'accessibilityRole'
      | 'accessibilityState'
      | 'aria-disabled'
      | 'onMoveShouldSetResponder'
      | 'onResponderGrant'
      | 'onResponderMove'
      | 'onResponderRelease'
      | 'onStartShouldSetResponder'
    > {
  readonly children?: ReactNode;
  readonly disabled?: boolean;
  readonly label?: string;
  readonly onPress?: unknown;
  readonly onLongPress?: unknown;
  readonly onChange?: unknown;
  readonly onValueChange?: unknown;
  readonly onAccessibilityTap?: unknown;
  readonly onAccessibilityAction?: unknown;
  readonly accessibilityActions?: readonly unknown[];
}

const actionRoles = new Set([
  'adjustable',
  'button',
  'checkbox',
  'combobox',
  'dropdownlist',
  'imagebutton',
  'keyboardkey',
  'link',
  'menuitem',
  'option',
  'radio',
  'scrollbar',
  'search',
  'searchbox',
  'slider',
  'spinbutton',
  'switch',
  'tab',
  'togglebutton',
  'treeitem',
]);

export function hasAuthoredName(props: AccessibleNameProps): boolean {
  return (
    readAccessibilityProp(props, nativeName) !== undefined ||
    readAccessibilityProp(props, nativeLabelledBy) !== undefined
  );
}

export function isAuthoredControl(node: ReactNode): node is ReactElement<ActionProps> {
  if (!isValidElement<ActionProps>(node)) return false;
  const { type, props } = node;
  // React Native calls responder predicates during gestures with the actual event.
  return (
    type === Pressable ||
    type === Switch ||
    type === TextInput ||
    (typeof type !== 'string' && isMarkedInteractive(type)) ||
    actionRoles.has(readAccessibilityProp(props, nativeRole) ?? '') ||
    Boolean(props.accessibilityActions?.length) ||
    (typeof props.onResponderMove === 'function' &&
      (typeof props.onStartShouldSetResponder === 'function' ||
        typeof props.onMoveShouldSetResponder === 'function')) ||
    [
      props.onPress,
      props.onLongPress,
      props.onChange,
      props.onValueChange,
      props.onAccessibilityTap,
      props.onAccessibilityAction,
      props.onResponderGrant,
      props.onResponderRelease,
    ].some((handler) => typeof handler === 'function')
  );
}

export function isDisabledAction(props: ActionProps): boolean {
  return (
    props.disabled === true ||
    (props['aria-disabled'] ?? props.accessibilityState?.disabled) === true
  );
}

export function countAuthoredControls(content: ReactNode): number {
  return authoredChildren(content).reduce<number>((count, child) => {
    if (
      !isValidElement<ActionProps & ViewProps>(child) ||
      isAccessibilitySubtreeHidden(child.props)
    )
      return count;
    const { children } = child.props;
    return count + (isAuthoredControl(child) ? 1 : countAuthoredControls(children));
  }, 0);
}
