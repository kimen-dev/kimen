import { afterEach, beforeEach, jest } from '@jest/globals';
import { render, screen } from '@testing-library/react-native';
import type { ReactElement } from 'react';
import type { AccessibilityState } from 'react-native';
import { AccessibilityInfo, Animated, processColor, StyleSheet } from 'react-native';

import { KimenThemeProvider } from '@kimen/react-native/theme';
import type { KimenThemeProviderProps } from '@kimen/react-native/theme';
import { selectNativeTheme } from '@kimen/react-native/theme/onmars';
import { tokens as button } from '@kimen/react-native/theme/onmars/ki-button';
import { tokens as icon } from '@kimen/react-native/theme/onmars/ki-icon';
import { tokens as iconButton } from '@kimen/react-native/theme/onmars/ki-icon-button';
import { tokens as spinner } from '@kimen/react-native/theme/onmars/ki-spinner';
import { selectNativeTheme as material } from '@kimen/react-native/theme/material3';
import { tokens as materialButton } from '@kimen/react-native/theme/material3/ki-button';
import { tokens as materialIcon } from '@kimen/react-native/theme/material3/ki-icon';
import { tokens as materialIconButton } from '@kimen/react-native/theme/material3/ki-icon-button';
import { tokens as materialSpinner } from '@kimen/react-native/theme/material3/ki-spinner';

const onmarsGroups = [button, icon, iconButton, spinner];
export const materialGroups = [materialButton, materialIcon, materialIconButton, materialSpinner];

export function themed(view: ReactElement, options: Partial<KimenThemeProviderProps> = {}) {
  return (
    <KimenThemeProvider
      theme={selectNativeTheme}
      groups={options.theme === material ? materialGroups : onmarsGroups}
      {...options}
    >
      {view}
    </KimenThemeProvider>
  );
}

export function renderThemed(view: ReactElement, options: Partial<KimenThemeProviderProps> = {}) {
  return render(themed(view, options));
}

export function styles(node: { readonly props: { readonly style?: unknown } }) {
  return StyleSheet.flatten(node.props.style as Record<string, unknown>) ?? {};
}

export function controlPaint(control: ReturnType<typeof screen.getByRole>) {
  return styles(first(control.children.filter((child) => typeof child !== 'string')));
}

export const announce = () => {
  const spoken = jest
    .spyOn(AccessibilityInfo, 'announceForAccessibilityWithOptions')
    .mockImplementation(() => undefined);
  spoken.mockClear();
  return spoken;
};

beforeEach(() => {
  jest.spyOn(Animated, 'loop').mockImplementation((animation) => ({
    ...animation,
    start: jest.fn(),
    stop: jest.fn(),
    reset: jest.fn(),
  }));
});
afterEach(() => {
  jest.restoreAllMocks();
});

export function hosts(type: string) {
  return screen.container.queryAll((node) => node.type.startsWith(type));
}

export function svgHost() {
  const node = hosts('RNSVGSvgView')[0];
  if (!node) throw new Error('Expected rendered native SVG');
  return node;
}

export function paint(brush: unknown) {
  return typeof brush === 'object' && brush !== null && 'payload' in brush
    ? brush.payload
    : typeof brush === 'string'
      ? processColor(brush)
      : brush;
}

export function first<T>(items: readonly T[]): T {
  const item = items[0];
  if (item === undefined) throw new Error('Expected a rendered host node');
  return item;
}

export function state(node: {
  readonly props: { readonly accessibilityState?: unknown };
}): AccessibilityState {
  return node.props.accessibilityState ?? {};
}
