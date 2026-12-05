import { tokens as mdSpinner } from '@kimen/react-native/theme/material3/ki-spinner';
import { tokens as mdIconButton } from '@kimen/react-native/theme/material3/ki-icon-button';
import { tokens as mdButton } from '@kimen/react-native/theme/material3/ki-button';
import { tokens as spinner } from '@kimen/react-native/theme/onmars/ki-spinner';
import { tokens as iconButton } from '@kimen/react-native/theme/onmars/ki-icon-button';
import { tokens as button } from '@kimen/react-native/theme/onmars/ki-button';
import { afterEach, beforeEach, jest } from '@jest/globals';
import { fireEvent, render, screen } from '@testing-library/react-native';
import type { ReactElement } from 'react';
import { AccessibilityInfo, AppState, View } from 'react-native';

import { KimenThemeProvider } from '@kimen/react-native/theme';
import type {
  KimenThemeProviderProps,
  NativeTokenGroup,
  NativeSafeAreaInsets,
} from '@kimen/react-native/theme';
import { selectNativeTheme as onmars } from '@kimen/react-native/theme/onmars';
import { tokens as icon } from '@kimen/react-native/theme/onmars/ki-icon';
import { selectNativeTheme as material } from '@kimen/react-native/theme/material3';
import { tokens as mdIcon } from '@kimen/react-native/theme/material3/ki-icon';

import { first, state } from './support.js';

export { first, hosts, paint, styles } from './support.js';
export { material };
const currentAppState = AppState.currentState;
beforeEach(() => {
  AppState.currentState = 'active';
});

const baseGroups = [button, iconButton, spinner, icon];
const mdGroups = [mdButton, mdIconButton, mdSpinner, mdIcon];

type Settings = Partial<KimenThemeProviderProps> & { motion?: boolean };

export function overlayTests(...pairs: readonly (readonly [NativeTokenGroup, NativeTokenGroup])[]) {
  function overlayTheme(node: ReactElement, { motion = false, ...props }: Settings = {}) {
    const selector = props.theme ?? onmars;
    const materialTheme = selector === material;
    const groups = [
      ...(materialTheme ? mdGroups : baseGroups),
      ...pairs.map(([base, md]) => (materialTheme ? md : base)),
    ];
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

export function measureFrames(...frames: readonly [number, number, number, number][]) {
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
