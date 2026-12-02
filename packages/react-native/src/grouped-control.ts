import { createContext } from 'react';
import type { ViewProps, ViewStyle } from 'react-native';

interface GroupedPresentation {
  readonly focus: Pick<
    ViewProps,
    'accessible' | 'focusable' | 'screenReaderFocusable' | 'importantForAccessibility'
  >;
  readonly joined: boolean;
  readonly corners: Pick<
    ViewStyle,
    | 'borderTopStartRadius'
    | 'borderBottomStartRadius'
    | 'borderTopEndRadius'
    | 'borderBottomEndRadius'
  >;
  readonly startBorder: number | undefined;
}

export const GroupedControl = createContext<GroupedPresentation | null>(null);
