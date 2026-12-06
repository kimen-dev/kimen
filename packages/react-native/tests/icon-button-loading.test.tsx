// @native:ki-icon-button
// @spec:046-button-loading
import { KiIcon } from '@kimen/react-native/ki-icon';
import type { KiIconButtonProps } from '@kimen/react-native/ki-icon-button';
import { KiIconButton } from '@kimen/react-native/ki-icon-button';
import '@kimen/react-native/icons/x';
import { selectNativeTheme } from '@kimen/react-native/theme/onmars';
import { expect, it, jest } from '@jest/globals';
import { fireEvent, screen } from '@testing-library/react-native';
import { Animated, I18nManager, Platform } from 'react-native';
import {
  announce,
  controlPaint,
  hosts,
  paint,
  renderThemed,
  state,
  styles,
  themed,
} from './support.js';

const label = 'Refresh results';
const button = () => screen.getByRole('button', { name: label });
const control = (options: Omit<KiIconButtonProps, 'label'> = {}) => (
  <KiIconButton label={label} {...options}>
    <KiIcon name="x" />
  </KiIconButton>
);
const ring = () => hosts('RNSVGCircle');

it.each([
  { rtl: false, density: 'compact' },
  { rtl: true, density: 'default' },
] as const)(
  'S3 centers the icon button ring without moving its $density surface (RTL: $rtl)',
  async ({ rtl, density }) => {
    jest.replaceProperty(I18nManager, 'isRTL', rtl);
    const options = { density };
    const view = await renderThemed(control(), options);
    const host = button();
    const geometry = () => {
      const { width, height, minWidth, minHeight } = controlPaint(button());
      return { width, height, minWidth, minHeight };
    };
    const rest = geometry();
    expect(styles(host).direction).toBe(rtl ? 'rtl' : 'ltr');
    expect(Number(rest.minHeight ?? rest.height)).toBeGreaterThan(0);

    await view.rerender(themed(control({ loading: true }), options));
    expect(button()).toBe(host);
    expect(geometry()).toEqual(rest);
    const center = button().queryAll(
      (node) =>
        styles(node).position === 'absolute' &&
        styles(node).alignItems === 'center' &&
        styles(node).justifyContent === 'center' &&
        node.queryAll((child) => child.type === 'RNSVGCircle').length === 2,
    );
    expect(center).toHaveLength(1);
  },
);

it('S4 restores the actual glyph, clears busy and lets the icon button activate', async () => {
  const onClick = jest.fn();
  const view = await renderThemed(control({ onClick }));
  const glyph = hosts('RNSVGPath').map((path) => path.props.d);
  expect(glyph.length).toBeGreaterThan(0);

  await view.rerender(themed(control({ loading: true, onClick })));
  expect(state(button()).busy).toBe(true);
  expect(ring()).toHaveLength(2);
  await view.rerender(themed(control({ onClick })));

  expect(state(button()).busy).toBe(false);
  expect(ring()).toHaveLength(0);
  expect(hosts('RNSVGPath').map((path) => path.props.d)).toEqual(glyph);
  expect(button().queryAll((node) => styles(node).opacity === 0)).toHaveLength(0);
  await fireEvent.press(button());
  expect(onClick).toHaveBeenCalledTimes(1);
});

it('S5 keeps disabled ink and glyph, omits the ring and never announces loading', async () => {
  jest.replaceProperty(Platform, 'OS', 'ios');
  const spoken = announce();
  const onClick = jest.fn();
  const view = await renderThemed(control({ disabled: true, onClick }));
  const disabledPaint = controlPaint(button());
  const glyph = hosts('RNSVGPath').map((path) => path.props.d);
  expect(glyph.length).toBeGreaterThan(0);

  await view.rerender(themed(control({ disabled: true, loading: true, onClick })));
  expect(button()).toBeDisabled();
  expect(button().props.focusable).toBe(false);
  expect(state(button()).busy).toBe(false);
  expect(controlPaint(button())).toEqual(disabledPaint);
  expect(ring()).toHaveLength(0);
  expect(hosts('RNSVGPath').map((path) => path.props.d)).toEqual(glyph);
  expect(button().queryAll((node) => styles(node).opacity === 0)).toHaveLength(0);
  expect(spoken).not.toHaveBeenCalled();
  await fireEvent.press(button());
  expect(onClick).not.toHaveBeenCalled();
});

it('S14 S15 S17 follows the motion preference and paints the ring in the icon foreground ink', async () => {
  const start = jest.fn();
  const stop = jest.fn();
  const loop = jest.spyOn(Animated, 'loop').mockReturnValue({ start, stop, reset: jest.fn() });
  const timing = jest.spyOn(Animated, 'timing');
  const options = {
    tokens: {
      'ki-button-primary-neutral-rest-fg': '#7a1fa2',
      'ki-button-primary-neutral-rest-bg': '#ffffff',
    },
  };
  const view = await renderThemed(control({ variant: 'primary' }), options);
  expect(loop).not.toHaveBeenCalled();
  const foreground = paint(hosts('RNSVGGroup')[0]?.props.stroke);
  expect(foreground).toBe(paint('#7a1fa2'));

  await view.rerender(themed(control({ variant: 'primary', loading: true }), options));
  expect(timing).toHaveBeenCalledTimes(1);
  expect(loop.mock.calls[0]?.[0]).toBe(timing.mock.results[0]?.value);
  expect(start).toHaveBeenCalledTimes(1);
  expect(paint(ring()[1]?.props.stroke)).toBe(foreground);
  await view.rerender(
    themed(control({ variant: 'primary', loading: true }), {
      ...options,
      theme: (input) => selectNativeTheme({ ...input, reducedMotion: true }),
    }),
  );
  expect(stop).toHaveBeenCalledTimes(1);
  expect(start).toHaveBeenCalledTimes(1);
  expect(paint(ring()[1]?.props.stroke)).toBe(foreground);
});
