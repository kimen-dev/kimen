import { createContext } from 'react';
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

interface ControlState {
  readonly activate: () => void;
  readonly checked: AccessibilityState['checked'];
  readonly pressed: boolean;
  readonly radius: number;
}

interface GroupedPresentation {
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
  readonly paint?: (
    role: AccessibilityRole,
    state: AccessibilityState | undefined,
    disabled: boolean | undefined,
  ) => ControlPaint | undefined;
}

export const GroupedControl = createContext<GroupedPresentation | null>(null);

export const GroupedAnchorPresentation = createContext<{
  anchor: ReactElement;
  presentation: GroupedPresentation;
} | null>(null);

type GroupedAnchor = 'anchor' | 'children';
const groupedAnchors = new WeakMap<object, GroupedAnchor>();

export function markGroupedAnchor(component: object, slot: GroupedAnchor): void {
  groupedAnchors.set(component, slot);
}

export function groupedAnchorSlot(component: unknown): GroupedAnchor | undefined {
  return typeof component === 'function' ? groupedAnchors.get(component) : undefined;
}
