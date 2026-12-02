// @native:ki-calendar
// @spec:234-ki-calendar
import { expect, it, jest } from '@jest/globals';
import { KiCalendar } from '@kimen/react-native/ki-calendar';
import { selectNativeTheme as material } from '@kimen/react-native/theme/material3';
import { tokens as materialCalendar } from '@kimen/react-native/theme/material3/ki-calendar';
import { selectNativeTheme } from '@kimen/react-native/theme/onmars';
import { tokens as calendar } from '@kimen/react-native/theme/onmars/ki-calendar';
import { fireEvent, screen } from '@testing-library/react-native';
import { processColor } from 'react-native';
import { renderData } from './data-support.js';
import { first, state, styles } from './support.js';

it('S5 distinguishes today from the selected date and keeps its outline when selected', async () => {
  jest.useFakeTimers({ now: new Date(2026, 10, 19, 12) });
  try {
    await renderData(<KiCalendar date="2026-11-18" locale="en-US" />, [calendar], {
      scheme: 'light',
    });
    const theme = selectNativeTheme({ scheme: 'light' }).tokens;
    const today = () => screen.getByRole('button', { name: 'November 19, 2026, Today' });
    const selected = screen.getByRole('button', { name: 'November 18, 2026' });
    expect(state(today()).selected).toBe(false);
    expect(state(selected).selected).toBe(true);
    expect(styles(today()).backgroundColor).not.toBe(styles(selected).backgroundColor);
    expect(styles(today()).borderColor).toBe(theme['ki-outline-primary-high-em']);
    await fireEvent.press(today());
    expect(state(today()).selected).toBe(true);
    expect(styles(today()).borderColor).toBe(theme['ki-text-primary-on-primary']);
  } finally {
    jest.useRealTimers();
  }
});

function paintColor(color: unknown) {
  if (typeof color !== 'string') throw new TypeError('Expected a rendered color');
  const packed = processColor(color);
  if (typeof packed !== 'number') throw new Error(`Unsupported test color ${color}`);
  return {
    rgb: [(packed >>> 16) & 255, (packed >>> 8) & 255, packed & 255],
    opacity: (packed >>> 24) / 255,
  };
}

function painted(color: unknown, backdrop: number[]) {
  const { rgb, opacity } = paintColor(color);
  return rgb.map((channel, index) => channel * opacity + (backdrop[index] ?? 0) * (1 - opacity));
}

function contrast(ink: unknown, background: number[]) {
  const luminance = (rgb: number[]) =>
    rgb.reduce((sum, channel, index) => {
      const value = channel / 255;
      return (
        sum +
        ([0.2126, 0.7152, 0.0722][index] ?? 0) *
          (value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4)
      );
    }, 0);
  const a = luminance(painted(ink, background));
  const b = luminance(background);
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}

it.each([
  ['onmars light', selectNativeTheme, calendar, 'light'],
  ['onmars dark', selectNativeTheme, calendar, 'dark'],
  ['material3 light', material, materialCalendar, 'light'],
  ['material3 dark', material, materialCalendar, 'dark'],
] as const)(
  'S5 keeps selected-day text, outline and event labels readable in %s',
  async (_name, theme, group, scheme) => {
    jest.useFakeTimers({ now: new Date(2026, 10, 18, 12) });
    try {
      const date = '2026-11-18';
      const events = ['First', 'Second', 'Third'].map((title) => ({
        id: title,
        start: date,
        title,
      }));
      await renderData(<KiCalendar date={date} locale="en-US" events={events} />, [group], {
        theme,
        scheme,
      });
      const day = () => screen.getByRole('button', { name: 'November 18, 2026, Today' });
      const layer = () =>
        day().queryAll(
          (node) =>
            styles(node).backgroundColor === theme({ scheme }).tokens['ki-state-layer-pressed'],
        );
      const canvas = paintColor(group.select({ scheme })['ki-calendar-bg']).rgb;
      const selected = painted(styles(day()).backgroundColor, canvas);
      expect(contrast(styles(screen.getByText('18')).color, selected)).toBeGreaterThanOrEqual(4.5);
      expect(contrast(styles(day()).borderColor, selected)).toBeGreaterThanOrEqual(3);
      for (const label of ['First, All day', 'Second, All day', '+1 more']) {
        const button = screen.getByRole('button', { name: label });
        const fill = styles(
          first(button.queryAll((node) => node.type.startsWith('View'))),
        ).backgroundColor;
        expect(
          contrast(styles(screen.getByText(label)).color, painted(fill, canvas)),
        ).toBeGreaterThanOrEqual(4.5);
      }
      const restingFill = styles(day()).backgroundColor;
      await fireEvent(day(), 'responderGrant', {
        nativeEvent: { pageX: 0, pageY: 0 },
        persist: jest.fn(),
      });
      expect(styles(day()).backgroundColor).toBe(restingFill);
      const pressed = painted(styles(first(layer())).backgroundColor, selected);
      expect(contrast(styles(screen.getByText('18')).color, pressed)).toBeGreaterThanOrEqual(4.5);
      expect(contrast(styles(day()).borderColor, pressed)).toBeGreaterThanOrEqual(3);
    } finally {
      jest.useRealTimers();
    }
  },
);
