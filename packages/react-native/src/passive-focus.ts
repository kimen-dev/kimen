import { Platform } from 'react-native';
import type { ViewProps } from 'react-native';

export type PassiveFocusProps = Pick<
  ViewProps,
  'accessible' | 'focusable' | 'screenReaderFocusable' | 'importantForAccessibility'
>;

const passive = { focusable: false } as const;

// Android sets hardware focus through accessible. TalkBack uses a separate flag.
// Static literals let entry bundles drop reader paths they never use.
const androidReader = {
  focusable: false,
  screenReaderFocusable: true,
  importantForAccessibility: 'yes',
} as const;
const androidNamed = {
  focusable: false,
  screenReaderFocusable: true,
  importantForAccessibility: 'yes',
  accessible: false,
} as const;

export function namedPassiveFocus(platform: string): PassiveFocusProps {
  return platform === 'android' ? androidNamed : { ...passive, accessible: true };
}

export function passiveAccessibility(platform: string = Platform.OS): PassiveFocusProps {
  return platform === 'android' ? androidReader : { ...passive, accessible: platform === 'ios' };
}

// Field headings nominate their own view for accessibility.
export function fieldPassiveFocus(platform: string): PassiveFocusProps {
  return { ...passive, accessible: platform !== 'android', importantForAccessibility: 'yes' };
}

export function graphicPassiveFocus(platform: string, named: boolean): PassiveFocusProps {
  const android = platform === 'android';
  return {
    ...passive,
    accessible: named && !android,
    screenReaderFocusable: named && android,
    importantForAccessibility: named ? 'yes' : 'no-hide-descendants',
  };
}
