// @native:ki-button
// @spec:046-button-loading
import { KiButton } from '@kimen/react-native/ki-button';
import { selectNativeTheme } from '@kimen/react-native/theme/onmars';
import { expect, it, jest } from '@jest/globals';
import { fireEvent, screen } from '@testing-library/react-native';
import { Animated, I18nManager } from 'react-native';
import {
  announce,
  first,
  hosts,
  paint,
  renderThemed,
  state,
  styles,
  svgHost,
  themed,
} from './support.js';

const label = 'Save changes';
const button = () => screen.getByRole('button', { name: label });
const compareGeometry = (node: ReturnType<typeof button>) => {
  const { minWidth, minHeight, width, direction } = styles(node);
  return { minWidth, minHeight, width, direction };
};

it('S3 keeps the painted surface and label dimensions in either compact or RTL independently', async () => {
  const view = await renderThemed(<KiButton>{label}</KiButton>);
  for (const [direction, density] of [
    ['ltr', 'compact'],
    ['rtl', 'default'],
  ] as const) {
    const rtl = jest.replaceProperty(I18nManager, 'isRTL', direction === 'rtl');
    await view.rerender(themed(<KiButton>{label}</KiButton>, { density }));
    const layout = () => {
      const surface = first(
        button().queryAll((node) => typeof styles(node).borderWidth === 'number'),
      );
      const { minHeight, width } = styles(surface);
      const { fontSize, lineHeight } = styles(screen.getByText(label));
      return { minHeight, width, fontSize, lineHeight };
    };
    const rest = layout();
    expect(styles(button()).direction).toBe(direction);
    expect(rest.minHeight).toEqual(expect.any(Number));
    await view.rerender(themed(<KiButton loading>{label}</KiButton>, { density }));
    expect(layout()).toEqual(rest);
    rtl.restore();
  }
});

it('S3 S4 S5 retains RTL compact layout, restores the action and honors disabled precedence', async () => {
  jest.replaceProperty(I18nManager, 'isRTL', true);
  const spoken = announce();
  const action = jest.fn();
  const context = { density: 'compact' as const };
  const view = await renderThemed(<KiButton onClick={action}>{label}</KiButton>, context);
  const geometry = compareGeometry(button());
  expect(geometry.direction).toBe('rtl');
  await view.rerender(
    themed(
      <KiButton loading onClick={action}>
        {label}
      </KiButton>,
      context,
    ),
  );
  expect(compareGeometry(button())).toEqual(geometry);
  expect(svgHost()).toBeTruthy();
  await view.rerender(themed(<KiButton onClick={action}>{label}</KiButton>, context));
  expect(hosts('RNSVGSvgView')).toHaveLength(0);
  await fireEvent.press(button());
  expect(action).toHaveBeenCalledTimes(1);
  const announcements = spoken.mock.calls.length;
  await view.rerender(
    themed(
      <KiButton disabled loading onClick={action}>
        {label}
      </KiButton>,
      context,
    ),
  );
  expect(button().props.focusable).toBe(false);
  expect(button()).toBeDisabled();
  expect(state(button()).busy).toBe(false);
  expect(hosts('RNSVGSvgView')).toHaveLength(0);
  expect(spoken).toHaveBeenCalledTimes(announcements);
});

it('S15 S17 draws a stationary ring in the foreground ink with reduced motion', async () => {
  const timing = jest.spyOn(Animated, 'timing');
  const theme = (options?: Parameters<typeof selectNativeTheme>[0]) =>
    selectNativeTheme({ ...options, reducedMotion: true });
  await renderThemed(
    <KiButton variant="primary" loading>
      {label}
    </KiButton>,
    {
      theme,
      tokens: { 'ki-button-primary-neutral-rest-fg': '#7a1fa2' },
    },
  );
  const circles = hosts('RNSVGCircle');
  expect(paint(circles[1]?.props.stroke)).toBe(paint('#7a1fa2'));
  expect(timing).not.toHaveBeenCalled();
});

it('S14 rotates the text button ring while motion is enabled', async () => {
  const start = jest.fn();
  const loop = jest
    .spyOn(Animated, 'loop')
    .mockReturnValue({ start, stop: jest.fn(), reset: jest.fn() });
  const view = await renderThemed(<KiButton>{label}</KiButton>);
  expect(loop).not.toHaveBeenCalled();
  await view.rerender(themed(<KiButton loading>{label}</KiButton>));
  expect(loop).toHaveBeenCalledTimes(1);
  expect(start).toHaveBeenCalledTimes(1);
});
