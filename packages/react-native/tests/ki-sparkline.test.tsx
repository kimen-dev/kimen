// @native:ki-sparkline
// @spec:181-ki-sparkline
import { expect, it, jest } from '@jest/globals';
import { KiSparkline } from '@kimen/react-native/ki-sparkline';
import { tokens as sparkline } from '@kimen/react-native/theme/onmars/ki-sparkline';
import { fireEvent, screen } from '@testing-library/react-native';
import { I18nManager, Platform } from 'react-native';
import { dataView, renderData } from './data-support.js';
import { first, hosts, paint, svgHost } from './support.js';

const defaults = { label: 'Weekly usage', heading: undefined, description: undefined };
const line = () => first(hosts('RNSVGPath'));

it('S1 S2 renders a trend and endpoint, and replaces the path when values change', async () => {
  const view = await renderData(<KiSparkline {...defaults} values={[5, 6, 8]} />, [sparkline]);
  expect(hosts('RNSVGCircle')).toHaveLength(1);
  const initial = line().props.d;
  await view.rerender(dataView(<KiSparkline {...defaults} values="8,5,4" />, [sparkline]));
  expect(line().props.d).not.toBe(initial);
});

it('S3 exposes a named summary without marking its Android view accessible as a hardware stop', async () => {
  jest.replaceProperty(Platform, 'OS', 'android');
  await renderData(<KiSparkline {...defaults} description="Trending upward" values={[1, 2]} />, [
    sparkline,
  ]);
  const image = first(hosts('View').filter(({ props }) => props.accessibilityRole === 'image'));
  expect(image.props).toMatchObject({
    accessibilityLabel: 'Weekly usage, Trending upward',
    accessible: false,
    importantForAccessibility: 'yes',
  });
});

it('S4 omits an image with fewer than two finite values', async () => {
  await renderData(<KiSparkline {...defaults} values="1,invalid,Infinity" />, [sparkline]);
  expect(screen.queryByRole('image')).toBeNull();
  expect(hosts('RNSVGSvgView')).toHaveLength(0);
});

it('S5 S6 fits the measured slot and follows the neutral scheme ink', async () => {
  const graphic = <KiSparkline {...defaults} tone="neutral" values={[4, 2]} />;
  const view = await renderData(graphic, [sparkline], { scheme: 'light' });
  await fireEvent(screen.getByRole('image'), 'layout', { nativeEvent: { layout: { width: 150 } } });
  expect(svgHost().props.vbWidth).toBe(150);
  const light = paint(line().props.stroke);
  await view.rerender(dataView(graphic, [sparkline], { scheme: 'dark' }));
  const dark = paint(sparkline.select({ scheme: 'dark' })['ki-sparkline-neutral-ink']);
  expect(paint(line().props.stroke)).toBe(dark);
  expect(light).not.toBe(dark);
});

const rects = () => hosts('RNSVGRect');
const measure = (width: number) =>
  fireEvent(screen.getByRole('image'), 'layout', { nativeEvent: { layout: { width } } });
const geometry = () =>
  rects().map(({ props }) => ({
    x: (props.matrix as number[] | undefined)?.[4] ?? 0,
    y: (props.matrix as number[] | undefined)?.[5] ?? 0,
    width: Number(props.width),
    height: Number(props.height),
    rx: Number(props.rx),
  }));

it('S7 draws one proportional rectangle per value in reading order and no line', async () => {
  await renderData(<KiSparkline {...defaults} type="bar" values={[1, 4, 3, 7]} />, [sparkline]);
  await measure(150);
  const gap = sparkline.select({})['ki-sparkline-bar-gap'] ?? 0;
  const slot = (150 - 3 * gap) / 4;
  expect(hosts('RNSVGPath')).toHaveLength(0);
  expect(hosts('RNSVGCircle')).toHaveLength(0);
  const bars = geometry();
  expect(bars).toHaveLength(4);
  expect(bars.map(({ x }) => x)).toEqual(bars.map((_, index) => index * (slot + gap)));
  expect(bars.map(({ height }) => height / 28)).toEqual(
    [1 / 7, 4 / 7, 3 / 7, 1].map((fraction) => expect.closeTo(fraction, 5)),
  );
  for (const { y, height } of bars) expect(y + height).toBeCloseTo(28, 5);
});

it('S7 starts the bars at the opposite edge in a right-to-left layout', async () => {
  jest.replaceProperty(I18nManager, 'isRTL', true);
  await renderData(<KiSparkline {...defaults} type="bar" values={[1, 4, 3, 7]} />, [sparkline]);
  await measure(150);
  const xs = geometry().map(({ x }) => x);
  expect(xs).toHaveLength(4);
  expect(xs).toEqual([...xs].sort((a, b) => b - a));
  expect(xs[0]).toBeGreaterThan(xs[3] ?? Infinity);
});

it('S8 hangs negative bars below the baseline shared with the positive bars', async () => {
  await renderData(<KiSparkline {...defaults} type="bar" height={40} values={[3, -3, 6, -6]} />, [
    sparkline,
  ]);
  await measure(150);
  expect(geometry().map(({ y, height }) => [y, height])).toEqual([
    [10, 10],
    [20, 10],
    [0, 20],
    [20, 20],
  ]);
});

it('S9 exposes a bar trend as the same named image with its description', async () => {
  jest.replaceProperty(Platform, 'OS', 'android');
  await renderData(
    <KiSparkline {...defaults} type="bar" description="Trending upward" values={[1, 2]} />,
    [sparkline],
  );
  const image = first(hosts('View').filter(({ props }) => props.accessibilityRole === 'image'));
  expect(image.props).toMatchObject({
    accessibilityLabel: 'Weekly usage, Trending upward',
    accessible: false,
    importantForAccessibility: 'yes',
  });
});

it('S10 sets bar corners and spacing from the radius and gap tokens', async () => {
  await renderData(<KiSparkline {...defaults} type="bar" values={[1, 4, 3, 7]} />, [sparkline], {
    tokens: { 'ki-sparkline-bar-gap': 10, 'ki-sparkline-bar-radius': 1 },
  });
  await measure(150);
  const bars = geometry();
  expect(bars.map(({ x }) => x)).toEqual([0, 40, 80, 120]);
  expect(bars.map(({ width }) => width)).toEqual([30, 30, 30, 30]);
  expect(bars.map(({ rx }) => rx)).toEqual([1, 1, 1, 1]);
});
