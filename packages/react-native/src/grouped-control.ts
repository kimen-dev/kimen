import { createContext, useLayoutEffect } from 'react';
import type { ReactElement } from 'react';
import type {
  AccessibilityRole,
  AccessibilityState,
  PressableProps,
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
type ControlColors = [ink: string, fill: string, border: string, outline: string];
export type ResolveControlPaint = (
  colors: ControlColors,
  selected: boolean,
  overlay: string | undefined,
) => ControlColors;

interface ControlState {
  readonly activate: () => void;
  readonly checked: AccessibilityState['checked'];
  readonly pressed: boolean;
  readonly radius: number;
}

export interface GroupedPresentation {
  readonly onControlMountChange?: (() => void) | undefined;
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
  readonly paintColors?: ResolveControlPaint;
  readonly paint?: (
    role: AccessibilityRole,
    state: AccessibilityState | undefined,
    disabled: boolean | undefined,
  ) => ControlPaint | undefined;
}

export const GroupedControl = createContext<GroupedPresentation | null>(null);

export function useControlMountNotification(notify: (() => void) | undefined): void {
  useLayoutEffect(() => {
    notify?.();
    return notify;
  }, [notify]);
}
