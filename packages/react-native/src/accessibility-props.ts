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

type State = NonNullable<NativeAccessibilityProps['accessibilityState']>;
type Value = NonNullable<NativeAccessibilityProps['accessibilityValue']>;
type Alias =
  | keyof NativeAccessibilityProps
  | readonly ['accessibilityState', keyof State]
  | readonly ['accessibilityValue', keyof Value];

type AliasValue<Key extends Alias> = Key extends keyof NativeAccessibilityProps
  ? NativeAccessibilityProps[Key]
  : Key extends readonly ['accessibilityState', infer Field extends keyof State]
    ? State[Field]
    : Key extends readonly ['accessibilityValue', infer Field extends keyof Value]
      ? Value[Field]
      : never;

// Keep each alias list independently removable from production entries.
export const nativeName = ['aria-label', 'accessibilityLabel'] as const;
export const nativeLabelledBy = ['aria-labelledby', 'accessibilityLabelledBy'] as const;
export const nativeRole = ['role', 'accessibilityRole'] as const;
export const nativeHidden = ['aria-hidden', 'accessibilityElementsHidden'] as const;
export const nativeBusy = ['aria-busy', ['accessibilityState', 'busy']] as const;
export const nativeDisabled = [
  'disabled',
  'aria-disabled',
  ['accessibilityState', 'disabled'],
] as const;
export const nativeSelected = ['aria-selected', ['accessibilityState', 'selected']] as const;

/** Read the first defined value in React Native's precedence order. */
export function readAccessibilityProp<const Key extends Alias, Fallback = undefined>(
  props: NativeAccessibilityProps,
  aliases: readonly Key[],
  fallback?: Fallback,
): NonNullable<AliasValue<Key>> | Fallback | undefined {
  const paths: readonly Alias[] = aliases;
  for (const alias of paths) {
    const value =
      typeof alias === 'string'
        ? props[alias]
        : alias[0] === 'accessibilityState'
          ? props.accessibilityState?.[alias[1]]
          : props.accessibilityValue?.[alias[1]];
    if (value != null) return value as NonNullable<AliasValue<Key>>;
  }
  return fallback;
}
