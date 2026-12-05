import type { ViewProps } from 'react-native';

export type NativeAccessibilityProps = Pick<
  ViewProps,
  | 'accessibilityElementsHidden'
  | 'accessibilityLabel'
  | 'accessibilityLabelledBy'
  | 'accessibilityLiveRegion'
  | 'accessibilityRole'
  | 'accessibilityState'
  | 'accessibilityValue'
  | 'accessibilityViewIsModal'
  | 'aria-busy'
  | 'aria-checked'
  | 'aria-disabled'
  | 'aria-expanded'
  | 'aria-hidden'
  | 'aria-label'
  | 'aria-labelledby'
  | 'aria-live'
  | 'aria-modal'
  | 'aria-selected'
  | 'aria-valuemax'
  | 'aria-valuemin'
  | 'aria-valuenow'
  | 'aria-valuetext'
  | 'role'
> & { disabled?: boolean | null | undefined };

interface ResolvedAccessibilityProps {
  name: string | undefined;
  labelledBy: ViewProps['accessibilityLabelledBy'];
  role: string | undefined;
  hidden: boolean | undefined;
  modal: boolean | undefined;
  live: ViewProps['accessibilityLiveRegion'];
  state: NonNullable<ViewProps['accessibilityState']>;
  value: NonNullable<ViewProps['accessibilityValue']>;
}

/** Read an authored host the way React Native's View and Pressable resolve aliases. */
export function resolveAccessibilityProps(
  props: NativeAccessibilityProps,
  plainName?: string,
): ResolvedAccessibilityProps {
  return {
    name: props['aria-label'] ?? props.accessibilityLabel ?? plainName,
    labelledBy: props['aria-labelledby'] ?? props.accessibilityLabelledBy,
    role: props.role ?? props.accessibilityRole,
    hidden: props['aria-hidden'] ?? props.accessibilityElementsHidden,
    modal: props['aria-modal'] ?? props.accessibilityViewIsModal,
    live:
      props['aria-live'] === 'off' ? 'none' : (props['aria-live'] ?? props.accessibilityLiveRegion),
    state: {
      busy: props['aria-busy'] ?? props.accessibilityState?.busy,
      checked: props['aria-checked'] ?? props.accessibilityState?.checked,
      disabled: props.disabled ?? props['aria-disabled'] ?? props.accessibilityState?.disabled,
      expanded: props['aria-expanded'] ?? props.accessibilityState?.expanded,
      selected: props['aria-selected'] ?? props.accessibilityState?.selected,
    },
    value: {
      max: props['aria-valuemax'] ?? props.accessibilityValue?.max,
      min: props['aria-valuemin'] ?? props.accessibilityValue?.min,
      now: props['aria-valuenow'] ?? props.accessibilityValue?.now,
      text: props['aria-valuetext'] ?? props.accessibilityValue?.text,
    },
  };
}
