import { tokens as mdSpinner } from '@kimen/react-native/theme/material3/ki-spinner';
import { tokens as mdIconButton } from '@kimen/react-native/theme/material3/ki-icon-button';
import { tokens as mdButton } from '@kimen/react-native/theme/material3/ki-button';
import { tokens as spinner } from '@kimen/react-native/theme/onmars/ki-spinner';
import { tokens as iconButton } from '@kimen/react-native/theme/onmars/ki-icon-button';
import { tokens as button } from '@kimen/react-native/theme/onmars/ki-button';
import { afterEach, beforeEach, jest } from '@jest/globals';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import type { ReactElement } from 'react';
import { AccessibilityInfo, AppState, Dimensions, View } from 'react-native';

import { KimenThemeProvider } from '@kimen/react-native/theme';
import type { KimenThemeProviderProps, NativeTokenGroup } from '@kimen/react-native/theme';
import { selectNativeTheme as onmars } from '@kimen/react-native/theme/onmars';
import { tokens as icon } from '@kimen/react-native/theme/onmars/ki-icon';
import { selectNativeTheme as material } from '@kimen/react-native/theme/material3';
import { tokens as mdIcon } from '@kimen/react-native/theme/material3/ki-icon';

import { first, hosts, state, styles } from './support.js';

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

export async function layoutFabFirstAction(actionHeight = 44) {
  const { width } = styles(screen.getByTestId('kimen-composite-sheet'));
  if (typeof width !== 'number') return;
  const scrollport = first(hosts('RCTScrollView'));
  const padding = styles({ props: { style: scrollport.props.contentContainerStyle } });
  const actionWidth = width - 2 * Number(padding.paddingHorizontal ?? 0);
  const item = first(screen.getAllByRole('menuitem'));
  await fireEvent(item, 'layout', layout(actionWidth, actionHeight));
}

export async function presentAndLayoutFabCloser(actionHeight?: number) {
  if (actionHeight !== undefined) await layoutFabFirstAction(actionHeight);
  await fireEvent(modal(), 'show');
  const closer = first(expandedFab());
  const wrapper = closer.parent ?? closer;
  if (typeof wrapper.props.onLayout === 'function') {
    const { width, height } = styles(wrapper);
    await fireEvent(wrapper, 'layout', layout(Number(width), Number(height)));
  }
}

export async function layoutFabCloser(actionHeight: number | null = 44) {
  await presentAndLayoutFabCloser(actionHeight ?? undefined);
  await act(async () => {
    await new Promise<void>((complete) => {
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          complete();
        });
      });
    });
  });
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

export function measureFabFrames(
  opener: ViewMeasurement['measureInWindow'],
  viewport: ViewMeasurement['measureInWindow'],
  label = 'Actions',
  outer: ViewMeasurement['measureInWindow'] = (callback) => {
    const { width, height } = Dimensions.get('window');
    callback(0, 0, width, height);
  },
) {
  return measureFrames().mockImplementation(function (
    this: { props: { accessibilityLabel?: string; accessibilityViewIsModal?: boolean } },
    callback,
  ) {
    if (this.props.accessibilityViewIsModal) outer(callback);
    else if (this.props.accessibilityLabel === label) opener(callback);
    else viewport(callback);
  });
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
