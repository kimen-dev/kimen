import { afterEach, beforeEach, jest } from '@jest/globals';
import { fireEvent, render, screen } from '@testing-library/react-native';
import type { ReactElement } from 'react';
import { AccessibilityInfo, AppState, View } from 'react-native';

import { KimenThemeProvider } from '@kimen/react-native/theme';
import type {
  KimenThemeProviderProps,
  NativeComponentTag,
  NativeSafeAreaInsets,
} from '@kimen/react-native/theme';
import { selectNativeTheme as material } from '@kimen/react-native/theme/material3';

import { first, state } from './support.js';
import { nativeThemeNames, themeGroups, themeSelector } from './theme-support.js';

export { first, hosts, paint, styles } from './support.js';
export { material };
const currentAppState = AppState.currentState;
beforeEach(() => {
  AppState.currentState = 'active';
});

type Settings = Partial<KimenThemeProviderProps> & { motion?: boolean };

export function overlayTests(...tags: readonly NativeComponentTag[]) {
  function overlayTheme(node: ReactElement, { motion = false, ...props }: Settings = {}) {
    const selector = props.theme ?? themeSelector(first(nativeThemeNames));
    const groups =
      props.groups ??
      themeGroups(
        selector().theme,
        'ki-button',
        'ki-icon-button',
        'ki-spinner',
        'ki-icon',
        ...tags,
      );
    return (
      <KimenThemeProvider
        {...props}
        theme={(settings) => selector({ ...settings, reducedMotion: !motion })}
        groups={groups}
      >
        {node}
      </KimenThemeProvider>
    );
  }
  return {
    overlayTheme,
    renderOverlay: (node: ReactElement, settings?: Settings) =>
      render(overlayTheme(node, settings)),
  };
}

export function modal() {
  return first(screen.container.queryAll(({ type }) => type === 'Modal'));
}

export function modalContainer() {
  return first(
    screen.container.queryAll(
      ({ props }) =>
        props.accessibilityViewIsModal === true &&
        typeof props.onAccessibilityEscape === 'function',
    ),
  );
}

export function expandedFab() {
  return modalContainer().queryAll((node) => node.type === 'View' && state(node).expanded === true);
}

export const action = (name: string) => screen.getByRole('button', { name });
export const scrim = () =>
  screen.getByTestId('kimen-overlay-scrim', { includeHiddenElements: true });
export const spoken = () =>
  jest
    .spyOn(AccessibilityInfo, 'announceForAccessibility')
    .mockImplementation(() => undefined)
    .mockClear();
export const queuedSpeech = () =>
  jest
    .spyOn(AccessibilityInfo, 'announceForAccessibilityWithOptions')
    .mockImplementation(() => undefined)
    .mockClear();

export function layout(width: number, height: number) {
  return { nativeEvent: { layout: { x: 0, y: 0, width, height } } };
}

export async function reportSystemInsets(
  width: number,
  height: number,
  { top, bottom, start, end }: NativeSafeAreaInsets,
  direction: 'ltr' | 'rtl' = 'ltr',
) {
  const box = screen.getByTestId('kimen-system-inset-content', { includeHiddenElements: true });
  const area = first([box.parent].filter((node) => node !== null));
  await fireEvent(area, 'layout', layout(width, height));
  await fireEvent(box, 'layout', {
    nativeEvent: {
      layout: {
        x: direction === 'rtl' ? end : start,
        y: top,
        width: width - start - end,
        height: height - top - bottom,
      },
    },
  });
}

interface ViewMeasurement {
  measureInWindow: (callback: (...numbers: number[]) => void) => void;
  measureLayout: (
    root: unknown,
    callback: (x: number, y: number, w: number, h: number) => void,
  ) => void;
}
const viewMethods = (View as unknown as { prototype: ViewMeasurement }).prototype;

export function mockScreenReaderTarget(label: string) {
  const nativeTag = 481;
  const previous = Object.getOwnPropertyDescriptor(viewMethods, 'canonical');
  Object.defineProperty(viewMethods, 'canonical', {
    configurable: true,
    get(this: { props: { accessibilityLabel?: string } }) {
      return this.props.accessibilityLabel === label ? { nativeTag } : undefined;
    },
  });
  const focus = jest.spyOn(AccessibilityInfo, 'setAccessibilityFocus').mockClear();
  return {
    focus,
    nativeTag,
    restore: () => {
      if (previous) Object.defineProperty(viewMethods, 'canonical', previous);
      else Reflect.deleteProperty(viewMethods, 'canonical');
    },
  };
}

export function measureFrames(...frames: readonly (readonly [number, number, number, number])[]) {
  const measure = jest.spyOn(viewMethods, 'measureInWindow');
  for (const frame of frames)
    measure.mockImplementationOnce((callback) => {
      callback(...frame);
    });
  return measure;
}

export function measurePanel(x: number, y: number, width: number, height: number) {
  jest.spyOn(viewMethods, 'measureLayout').mockImplementation((_root, callback) => {
    callback(x, y, width, height);
  });
}

afterEach(() => {
  AppState.currentState = currentAppState;
  jest.useRealTimers();
});
