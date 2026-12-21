import { afterEach, beforeEach, jest } from '@jest/globals';
import { render, screen } from '@testing-library/react-native';
import type { ReactElement } from 'react';
import type { AccessibilityState } from 'react-native';
import { AccessibilityInfo, Animated, processColor, StyleSheet } from 'react-native';

import { KimenThemeProvider } from '@kimen/react-native/theme';
import type { KimenThemeProviderProps } from '@kimen/react-native/theme';
import { selectNativeTheme } from '@kimen/react-native/theme/onmars';
import { themeGroups } from './theme-support.js';

export const reducedMotionTheme: typeof selectNativeTheme = (settings) =>
  selectNativeTheme({ ...settings, reducedMotion: true });

export function themed(view: ReactElement, options: Partial<KimenThemeProviderProps> = {}) {
  const { theme = selectNativeTheme, groups, ...props } = options;
  return (
    <KimenThemeProvider
      {...props}
      theme={theme}
      groups={
        groups ?? themeGroups(theme().theme, 'ki-button', 'ki-icon', 'ki-icon-button', 'ki-spinner')
      }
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

export function svgStrokeColor(node: ReturnType<typeof hosts>[number]): string {
  let opacity = Number(node.props.strokeOpacity ?? 1);
  for (let layer: typeof node | null = node; layer; layer = layer.parent) {
    opacity *= Number(layer.props.opacity ?? styles(layer).opacity ?? 1);
  }
  return svgColor(node.props.stroke, opacity);
}

export function svgColor(brush: unknown, opacity = 1): string {
  const color = paint(brush);
  if (typeof color !== 'number') throw new Error('Expected native paint');
  const rgb = (color & 0xffffff).toString(16).padStart(6, '0');
  return `#${rgb}${Math.round((color >>> 24) * opacity)
    .toString(16)
    .padStart(2, '0')}`;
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

function packedPaint(value: unknown): number {
  if (typeof value !== 'string') throw new Error('Expected a rendered color');
  const color = processColor(value);
  if (typeof color !== 'number') throw new Error(`Unsupported paint ${value}`);
  return color;
}

export function paintOpacity(value: unknown): number {
  return (packedPaint(value) >>> 24) / 255;
}

/** Measure an alpha-composited rendered foreground against an opaque background. */
export function paintContrast(foreground: unknown, background: unknown): number {
  const ink = packedPaint(foreground);
  const surface = packedPaint(background);
  const alpha = (ink >>> 24) / 255;
  const luminance = (color: number, composite: boolean) =>
    [16, 8, 0].reduce((sum, shift, index) => {
      const channel = (color >>> shift) & 255;
      const value =
        (composite ? channel * alpha + ((surface >>> shift) & 255) * (1 - alpha) : channel) / 255;
      return (
        sum +
        (value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4) *
          ([0.2126, 0.7152, 0.0722][index] ?? 0)
      );
    }, 0);
  const a = luminance(ink, true) + 0.05;
  const b = luminance(surface, false) + 0.05;
  return Math.max(a, b) / Math.min(a, b);
}
