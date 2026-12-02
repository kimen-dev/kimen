// @native:ki-sparkline
// @spec:181-ki-sparkline
import { expect, it, jest } from '@jest/globals';
import { KiSparkline } from '@kimen/react-native/ki-sparkline';
import { tokens as sparkline } from '@kimen/react-native/theme/onmars/ki-sparkline';
import { fireEvent, screen } from '@testing-library/react-native';
import { Platform } from 'react-native';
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
