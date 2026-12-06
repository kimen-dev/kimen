import { createContext } from 'react';
import type { ReactElement } from 'react';
import type {
  AccessibilityRole,
  AccessibilityState,
  PressableProps,
  TextProps,
  ViewProps,
  ViewStyle,
} from 'react-native';

import type { NativeTokens } from './generated/theme-types.js';

type StringToken = {
  [Key in keyof NativeTokens]: NativeTokens[Key] extends string ? Key : never;
}[keyof NativeTokens];
type TokenPrefix<Key, Suffix extends 'fg' | 'bg'> = Key extends `${infer Prefix}-${Suffix}`
  ? Prefix
  : never;
export type ControlPaint = TokenPrefix<StringToken, 'fg'> & TokenPrefix<StringToken, 'bg'>;
export type ResolveControlInk = (
  paint: readonly [ink: string, fill: string, border: string, outline: string],
  overlay: string | undefined,
  press: readonly [restingFill: string, radius: number] | undefined,
  insetShadow: boolean,
) => [
  ink: string,
  border: string,
  outline: string,
  pressCue: ReactElement | undefined,
  backing: string | undefined,
];

interface ControlState {
  readonly activate: () => void;
  readonly checked: AccessibilityState['checked'];
  readonly pressed: boolean;
  readonly radius: number;
}

export interface GroupedPresentation {
  readonly onTextLayout?: TextProps['onTextLayout'];
  readonly decorate?: (control: ReactElement<PressableProps>, state: ControlState) => ReactElement;
  readonly host?: Pick<
    ViewProps,
    | 'accessible'
    | 'focusable'
    | 'screenReaderFocusable'
    | 'importantForAccessibility'
    | 'accessibilityActions'
    | 'onAccessibilityAction'
  >;
  readonly joined?: boolean;
  readonly corners?: Pick<
    ViewStyle,
    | 'borderTopStartRadius'
    | 'borderBottomStartRadius'
    | 'borderTopEndRadius'
    | 'borderBottomEndRadius'
  >;
  readonly startBorder?: number | undefined;
  readonly resolveInk?: ResolveControlInk;
  readonly paint?: (
    role: AccessibilityRole,
    state: AccessibilityState | undefined,
    disabled: boolean | undefined,
  ) => ControlPaint | undefined;
}

export const GroupedControl = createContext<GroupedPresentation | null>(null);
