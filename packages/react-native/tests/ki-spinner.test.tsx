// @native:ki-spinner
// @spec:071-ki-spinner
import { expect, it, jest } from '@jest/globals';
import { screen } from '@testing-library/react-native';
import { Animated, I18nManager } from 'react-native';
import { KiSpinner } from '@kimen/react-native/ki-spinner';
import { selectNativeTheme } from '@kimen/react-native/theme/onmars';
import { announce, renderThemed, styles, themed, hosts, paint, svgHost } from './support.js';

const label = 'Saving changes';

it('S1 S3 S4 defaults to a non-hardware-focusable medium ring and honors all sizes', async () => {
  const view = await renderThemed(<KiSpinner label={label} />);
  expect(screen.getByRole('progressbar', { name: label }).props.focusable).toBe(false);
  expect(screen.queryByText(label)).toBeNull();
  expect(svgHost().props.bbWidth).toBe(20);
  for (const [size, diameter] of [
    ['sm', 16],
    ['lg', 32],
    ['unknown', 20],
  ] as const) {
    await view.rerender(
      themed(<KiSpinner label={label} size={size as 'sm'} variant={'unknown' as 'ring'} />),
    );
    expect(svgHost().props.bbWidth).toBe(diameter);
  }
});

it('S2 S5 S6 S12 dots show a label without duplicating the spoken activity update', async () => {
  const spoken = announce();
  const view = await renderThemed(<KiSpinner label={label} variant="dots" />);
  expect(spoken).toHaveBeenCalledTimes(1);
  expect(spoken).toHaveBeenCalledWith(label, { queue: true });
  await view.rerender(themed(<KiSpinner label={label} variant="dots" showLabel />));
  expect(screen.getByText(label)).toBeOnTheScreen();
  expect(styles(screen.getByText(label)).fontWeight).toBe(500);
  expect(spoken).toHaveBeenCalledTimes(1);
});

it('S7 S8 resolves separate ring inks and slows the ring while stopping dots under reduced motion', async () => {
  const timing = jest.spyOn(Animated, 'timing');
  const theme = (options?: Parameters<typeof selectNativeTheme>[0]) =>
    selectNativeTheme({ ...options, reducedMotion: true });
  const view = await renderThemed(<KiSpinner label={label} />, {
    theme,
    tokens: { 'ki-spinner-track': '#222222', 'ki-spinner-indicator': '#ffffff' },
  });
  const inks = hosts('RNSVGCircle').map(({ props }) => paint(props.stroke));
  expect(inks).toEqual([paint('#222222'), paint('#ffffff')]);
  expect(timing).toHaveBeenCalledWith(
    expect.anything(),
    expect.objectContaining({ duration: 2400 }),
  );
  timing.mockClear();
  await view.rerender(themed(<KiSpinner label={label} variant="dots" />, { theme }));
  expect(timing).not.toHaveBeenCalled();
});

it('S9 S10 keeps the graphic logically to the right of text in RTL and the small ring at 16 dp on touch', async () => {
  jest.replaceProperty(I18nManager, 'isRTL', true);
  await renderThemed(<KiSpinner label={label} size="sm" showLabel />, { density: 'touch' });
  const status = screen.getByRole('progressbar');
  expect(styles(status)).toMatchObject({ direction: 'rtl', flexDirection: 'row' });
  const [graphic, text] = status.children;
  expect(
    typeof graphic !== 'string' &&
      graphic?.queryAll((node) => node.type.startsWith('RNSVGSvgView')),
  ).toHaveLength(1);
  expect(typeof text !== 'string' && text?.type).toBe(screen.getByText(label).type);
  expect(svgHost().props.bbWidth).toBe(16);
});

it('S11 increased contrast preserves a distinct track and indicator and three visible dots', async () => {
  const theme = (options?: Parameters<typeof selectNativeTheme>[0]) =>
    selectNativeTheme({ ...options, increasedContrast: true });
  const view = await renderThemed(<KiSpinner label={label} />, { theme });
  const ink = hosts('RNSVGCircle').map(({ props }) => paint(props.stroke));
  expect(new Set(ink).size).toBe(2);
  expect(ink.every((value) => typeof value === 'number' && value !== 0)).toBe(true);
  await view.rerender(themed(<KiSpinner label={label} variant="dots" />, { theme }));
  expect(
    hosts('View').filter(
      (node) =>
        styles(node).width === 6 && styles(node).height === 6 && !!styles(node).backgroundColor,
    ),
  ).toHaveLength(3);
});
